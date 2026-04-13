#!/bin/bash

# =============================================================================
# macOS 模拟器清理脚本
# 功能：清理 Xcode 模拟器运行时、dyld 缓存和无效设备，释放系统数据空间
# 版本：1.0
# 注意：需要管理员权限，部分文件需要 sudo 删除
# =============================================================================

set -e  # 遇到错误时退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 打印带颜色的消息
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查是否以 root 运行
check_root() {
    if [[ $EUID -ne 0 ]]; then
        print_warning "部分操作需要管理员权限，请使用 sudo 运行此脚本"
        print_warning "或者输入管理员密码当提示时"
        echo ""
    fi
}

# 显示标题
show_header() {
    clear
    echo "================================================"
    echo "    macOS 模拟器清理工具 v1.0"
    echo "================================================"
    echo ""
}

# 检查必要工具
check_tools() {
    if ! command -v xcrun &> /dev/null; then
        print_error "未找到 xcrun 命令，请确保 Xcode 命令行工具已安装"
        print_info "运行: xcode-select --install"
        exit 1
    fi
}

# 显示当前状态
show_current_status() {
    print_info "当前系统状态："
    echo ""

    # 显示已安装的模拟器运行时
    print_info "已安装的模拟器运行时："
    xcrun simctl list runtimes 2>/dev/null || print_warning "无法获取运行时列表"
    echo ""

    # 显示 dyld 缓存大小
    if [[ -d "/Library/Developer/CoreSimulator/Caches/dyld" ]]; then
        local dyld_size=$(sudo du -sh /Library/Developer/CoreSimulator/Caches/dyld 2>/dev/null | cut -f1)
        print_info "dyld 缓存大小: ${dyld_size}"
    else
        print_info "dyld 缓存目录不存在"
    fi
    echo ""

    # 显示模拟器设备数量
    local device_count=$(xcrun simctl list devices 2>/dev/null | grep -c "(Shutdown\|Booted)")
    print_info "模拟器设备数量: ${device_count}"
    echo ""
}

# 确认函数
confirm_action() {
    local prompt="$1"
    local default="${2:-n}"

    if [[ "$default" == "y" ]]; then
        read -p "$prompt [Y/n]: " -r response
        response=${response:-Y}
    else
        read -p "$prompt [y/N]: " -r response
        response=${response:-N}
    fi

    [[ "$response" =~ ^[Yy]$ ]]
}

# 选项 1: 只清理 dyld 缓存
clean_dyld_cache() {
    print_info "正在清理 dyld 缓存..."

    local dyld_dir="/Library/Developer/CoreSimulator/Caches/dyld"

    if [[ ! -d "$dyld_dir" ]]; then
        print_warning "dyld 缓存目录不存在"
        return
    fi

    # 计算当前大小
    local before_size=$(sudo du -sh "$dyld_dir" 2>/dev/null | cut -f1)
    print_info "当前 dyld 缓存大小: ${before_size}"

    if confirm_action "确定要清理 dyld 缓存吗？（模拟器启动时会自动重建）"; then
        sudo rm -rf "${dyld_dir}"/*
        print_success "dyld 缓存已清理"

        # 验证清理结果
        if [[ -d "$dyld_dir" ]]; then
            local after_size=$(sudo du -sh "$dyld_dir" 2>/dev/null | cut -f1)
            print_info "清理后 dyld 缓存大小: ${after_size}"
        fi
    else
        print_info "已取消清理 dyld 缓存"
    fi
}

# 选项 2: 删除旧版 iOS 运行时
clean_old_ios_runtimes() {
    print_info "正在检查旧版 iOS 运行时..."

    # 获取当前所有 iOS 运行时
    local runtimes=$(xcrun simctl list runtimes 2>/dev/null | grep -i "iOS" || true)

    if [[ -z "$runtimes" ]]; then
        print_warning "未找到 iOS 运行时"
        return
    fi

    echo ""
    print_info "找到以下 iOS 运行时:"
    echo "$runtimes"
    echo ""

    # 提取版本号
    local versions=$(echo "$runtimes" | grep -oE '[0-9]+\.[0-9]+' | sort -V)
    local latest_version=$(echo "$versions" | tail -n1)

    print_info "最新版本: iOS ${latest_version}"

    # 找出旧版本
    local old_versions=$(echo "$versions" | grep -v "^${latest_version}$" || true)

    if [[ -z "$old_versions" ]]; then
        print_info "没有找到旧版本 iOS 运行时"
        return
    fi

    echo ""
    print_info "以下旧版本可以被删除:"
    for version in $old_versions; do
        echo "  - iOS ${version}"
    done
    echo ""

    if confirm_action "确定要删除这些旧版 iOS 运行时吗？"; then
        for version in $old_versions; do
            local runtime_path="/Library/Developer/CoreSimulator/Profiles/Runtimes/iOS ${version}.simruntime"
            if [[ -d "$runtime_path" ]]; then
                print_info "正在删除 iOS ${version} 运行时..."
                sudo rm -rf "$runtime_path"
                if [[ ! -d "$runtime_path" ]]; then
                    print_success "已删除 iOS ${version} 运行时"
                else
                    print_error "删除 iOS ${version} 运行时失败"
                fi
            fi
        done
    else
        print_info "已取消删除旧版 iOS 运行时"
    fi
}

# 选项 3: 删除 tvOS/watchOS/xrOS 运行时
clean_other_runtimes() {
    print_info "正在检查其他平台的运行时..."

    local platforms=("tvOS" "watchOS" "xrOS")
    local found_runtimes=()

    for platform in "${platforms[@]}"; do
        local runtime_path="/Library/Developer/CoreSimulator/Profiles/Runtimes/${platform}*.simruntime"
        if ls $runtime_path 1>/dev/null 2>&1; then
            found_runtimes+=("$platform")
        fi
    done

    if [[ ${#found_runtimes[@]} -eq 0 ]]; then
        print_info "未找到其他平台的运行时"
        return
    fi

    echo ""
    print_info "找到以下平台的运行时:"
    for platform in "${found_runtimes[@]}"; do
        echo "  - ${platform}"
    done
    echo ""

    if confirm_action "确定要删除这些平台的运行时吗？（如果你不做相关开发）"; then
        for platform in "${found_runtimes[@]}"; do
            local runtime_path="/Library/Developer/CoreSimulator/Profiles/Runtimes/${platform}*.simruntime"
            print_info "正在删除 ${platform} 运行时..."
            sudo rm -rf $runtime_path
            print_success "已删除 ${platform} 运行时"
        done
    else
        print_info "已取消删除其他平台运行时"
    fi
}

# 选项 4: 删除不可用设备
clean_unavailable_devices() {
    print_info "正在清理不可用的模拟器设备..."

    if confirm_action "确定要删除所有不可用的模拟器设备吗？"; then
        xcrun simctl delete unavailable
        print_success "已删除不可用的模拟器设备"
    else
        print_info "已取消删除不可用设备"
    fi
}

# 选项 5: 全部清理（保留最新 iOS 运行时）
clean_all_keep_latest_ios() {
    print_info "执行全部清理（保留最新 iOS 运行时）..."

    # 1. 清理 dyld 缓存
    clean_dyld_cache

    # 2. 删除旧版 iOS 运行时
    clean_old_ios_runtimes

    # 3. 删除其他平台运行时
    clean_other_runtimes

    # 4. 删除不可用设备
    clean_unavailable_devices

    print_success "全部清理完成"
}

# 选项 6: 彻底清理所有（包括设备数据）
clean_everything() {
    print_warning "警告：此操作将删除所有模拟器相关数据！"
    print_warning "包括："
    print_warning "  - 所有模拟器运行时"
    print_warning "  - 所有 dyld 缓存"
    print_warning "  - 所有模拟器设备数据"
    print_warning "  - Xcode 衍生数据（如果需要）"
    echo ""

    if confirm_action "确定要进行彻底清理吗？（删除后需要重新下载）" "n"; then
        # 1. 删除所有运行时
        print_info "正在删除所有模拟器运行时..."
        sudo rm -rf "/Library/Developer/CoreSimulator/Profiles/Runtimes/"*.simruntime

        # 2. 删除所有 dyld 缓存
        print_info "正在删除所有 dyld 缓存..."
        sudo rm -rf /Library/Developer/CoreSimulator/Caches/dyld/*

        # 3. 删除模拟器设备数据
        print_info "正在删除模拟器设备数据..."
        rm -rf ~/Library/Developer/CoreSimulator/Devices/

        # 4. 询问是否删除 Xcode 衍生数据
        if confirm_action "是否删除 Xcode 衍生数据？(~/Library/Developer/Xcode/DerivedData/)"; then
            rm -rf ~/Library/Developer/Xcode/DerivedData/
            print_success "已删除 Xcode 衍生数据"
        fi

        print_success "彻底清理完成"
    else
        print_info "已取消彻底清理"
    fi
}

# 显示菜单
show_menu() {
    echo ""
    print_info "请选择要执行的操作："
    echo ""
    echo "  1) 只清理 dyld 缓存（安全，自动重建）"
    echo "  2) 删除旧版 iOS 运行时（保留最新版）"
    echo "  3) 删除 tvOS/watchOS/xrOS 运行时"
    echo "  4) 删除不可用的模拟器设备"
    echo "  5) 全部清理（保留最新 iOS 运行时）"
    echo "  6) 彻底清理所有（包括设备数据）"
    echo "  7) 显示当前状态"
    echo "  0) 退出"
    echo ""
}

# 主函数
main() {
    show_header
    check_tools
    check_root

    # 显示初始状态
    show_current_status

    while true; do
        show_menu
        read -p "请选择选项 [0-7]: " -r choice

        case $choice in
            1)
                clean_dyld_cache
                ;;
            2)
                clean_old_ios_runtimes
                ;;
            3)
                clean_other_runtimes
                ;;
            4)
                clean_unavailable_devices
                ;;
            5)
                clean_all_keep_latest_ios
                ;;
            6)
                clean_everything
                ;;
            7)
                show_current_status
                ;;
            0)
                print_info "退出清理工具"
                echo ""
                print_info "提示：如果需要重新下载模拟器运行时，请打开 Xcode"
                print_info "      Xcode → Preferences → Platforms"
                exit 0
                ;;
            *)
                print_error "无效选项，请重新选择"
                ;;
        esac

        echo ""
        read -p "按回车键继续..." -r
        show_header
        show_current_status
    done
}

# 异常处理
trap 'print_error "脚本被用户中断"; exit 1' INT

# 运行主函数
main
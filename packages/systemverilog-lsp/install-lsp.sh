#!/usr/bin/env bash
# SystemVerilog LSP Server Installation Script
# Supports: svls, slang-server, verible-verilog-ls

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INSTALL_DIR="${HOME}/.local/bin"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Detect platform
detect_platform() {
    local os="$(uname -s)"
    local arch="$(uname -m)"

    case "$os" in
        Linux*)
            case "$arch" in
                x86_64) echo "linux-x64" ;;
                aarch64|arm64) echo "linux-arm64" ;;
                *) echo "unsupported" ;;
            esac
            ;;
        Darwin*)
            case "$arch" in
                x86_64) echo "darwin-x64" ;;
                arm64) echo "darwin-arm64" ;;
                *) echo "unsupported" ;;
            esac
            ;;
        MINGW*|MSYS*|CYGWIN*)
            echo "windows-x64"
            ;;
        *)
            echo "unsupported"
            ;;
    esac
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Install svls (Rust-based, lightweight)
install_svls() {
    log_info "Installing svls (SystemVerilog Language Server)..."

    if command_exists cargo; then
        cargo install svls
        log_success "svls installed successfully"
        return 0
    else
        log_error "Cargo not found. Please install Rust from https://rustup.rs/"
        return 1
    fi
}

# Install slang-server
install_slang_server() {
    log_info "Installing slang-server..."

    local platform="$(detect_platform)"
    if [[ "$platform" == "unsupported" ]]; then
        log_error "Unsupported platform: $(uname -s)/$(uname -m)"
        return 1
    fi

    log_info "Detected platform: $platform"

    # Get latest release info from GitHub
    local api_url="https://api.github.com/repos/suzizecat/slang-server/releases/latest"
    local release_info

    if command_exists curl; then
        release_info="$(curl -sL "$api_url")"
    elif command_exists wget; then
        release_info="$(wget -qO- "$api_url")"
    else
        log_error "curl or wget required for downloading"
        return 1
    fi

    # Parse download URL
    local download_url
    case "$platform" in
        linux-x64)
            download_url="$(echo "$release_info" | grep -o 'https://.*slang-server.*linux.*x64.*\.tar\.gz' | head -1)"
            ;;
        linux-arm64)
            download_url="$(echo "$release_info" | grep -o 'https://.*slang-server.*linux.*arm64.*\.tar\.gz' | head -1)"
            ;;
        darwin-x64)
            download_url="$(echo "$release_info" | grep -o 'https://.*slang-server.*darwin.*x64.*\.tar\.gz' | head -1)"
            ;;
        darwin-arm64)
            download_url="$(echo "$release_info" | grep -o 'https://.*slang-server.*darwin.*arm64.*\.tar\.gz' | head -1)"
            ;;
        windows-x64)
            download_url="$(echo "$release_info" | grep -o 'https://.*slang-server.*windows.*\.zip' | head -1)"
            ;;
    esac

    if [[ -z "$download_url" ]]; then
        log_error "Could not find download URL for platform: $platform"
        log_info "Please download manually from: https://github.com/suzizecat/slang-server/releases"
        return 1
    fi

    log_info "Download URL: $download_url"

    # Create temp directory
    local temp_dir="$(mktemp -d)"
    cd "$temp_dir"

    # Download
    log_info "Downloading slang-server..."
    if command_exists curl; then
        curl -sL -o archive "$download_url"
    else
        wget -q -O archive "$download_url"
    fi

    # Extract
    log_info "Extracting..."
    if [[ "$platform" == "windows-x64" ]]; then
        unzip -q archive
    else
        tar xzf archive
    fi

    # Install
    mkdir -p "$INSTALL_DIR"
    find . -name "slang-server*" -type f -executable -exec cp {} "$INSTALL_DIR/slang-server" \;
    chmod +x "$INSTALL_DIR/slang-server"

    # Cleanup
    cd - > /dev/null
    rm -rf "$temp_dir"

    log_success "slang-server installed to $INSTALL_DIR/slang-server"
    return 0
}

# Install Verible
install_verible() {
    log_info "Installing Verible (verible-verilog-ls)..."

    local platform="$(detect_platform)"
    if [[ "$platform" == "unsupported" ]]; then
        log_error "Unsupported platform: $(uname -s)/$(uname -m)"
        return 1
    fi

    log_info "Detected platform: $platform"

    # Get latest release
    local api_url="https://api.github.com/repos/chipsalliance/verible/releases/latest"
    local release_info

    if command_exists curl; then
        release_info="$(curl -sL "$api_url")"
    elif command_exists wget; then
        release_info="$(wget -qO- "$api_url")"
    else
        log_error "curl or wget required"
        return 1
    fi

    # Parse download URL
    local download_url
    case "$platform" in
        linux-x64)
            download_url="$(echo "$release_info" | grep -o 'https://.*verible.*linux.*static.*x86_64.*\.tar\.gz' | head -1)"
            ;;
        darwin-x64|darwin-arm64)
            download_url="$(echo "$release_info" | grep -o 'https://.*verible.*macOS.*\.tar\.gz' | head -1)"
            ;;
        windows-x64)
            download_url="$(echo "$release_info" | grep -o 'https://.*verible.*win64.*\.zip' | head -1)"
            ;;
    esac

    if [[ -z "$download_url" ]]; then
        log_error "Could not find download URL for platform: $platform"
        log_info "Please download manually from: https://github.com/chipsalliance/verible/releases"
        return 1
    fi

    log_info "Download URL: $download_url"

    # Create temp directory
    local temp_dir="$(mktemp -d)"
    cd "$temp_dir"

    # Download
    log_info "Downloading Verible..."
    if command_exists curl; then
        curl -sL -o archive "$download_url"
    else
        wget -q -O archive "$download_url"
    fi

    # Extract
    log_info "Extracting..."
    if [[ "$platform" == "windows-x64" ]]; then
        unzip -q archive
    else
        tar xzf archive
    fi

    # Install
    mkdir -p "$INSTALL_DIR"
    find . -name "verible-verilog-ls*" -type f -executable -exec cp {} "$INSTALL_DIR/verible-verilog-ls" \;
    chmod +x "$INSTALL_DIR/verible-verilog-ls"

    # Cleanup
    cd - > /dev/null
    rm -rf "$temp_dir"

    log_success "verible-verilog-ls installed to $INSTALL_DIR/verible-verilog-ls"
    return 0
}

# Check installed LSP servers
check_installations() {
    log_info "Checking installed SystemVerilog LSP servers..."
    echo ""

    local found=0

    if command_exists svls; then
        log_success "svls: $(which svls)"
        svls --version 2>&1 || true
        found=1
    else
        log_warning "svls: Not found"
    fi
    echo ""

    if command_exists slang-server; then
        log_success "slang-server: $(which slang-server)"
        slang-server --version 2>&1 || true
        found=1
    else
        log_warning "slang-server: Not found"
    fi
    echo ""

    if command_exists verible-verilog-ls; then
        log_success "verible-verilog-ls: $(which verible-verilog-ls)"
        verible-verilog-ls --version 2>&1 || true
        found=1
    else
        log_warning "verible-verilog-ls: Not found"
    fi
    echo ""

    if [[ $found -eq 0 ]]; then
        log_error "No SystemVerilog LSP servers found"
        return 1
    fi

    return 0
}

# Main menu
show_menu() {
    echo ""
    echo "======================================"
    echo "SystemVerilog LSP Server Installer"
    echo "======================================"
    echo ""
    echo "1) Install svls (Recommended for beginners)"
    echo "2) Install slang-server (Recommended for accuracy)"
    echo "3) Install Verible (Recommended for large projects)"
    echo "4) Install all"
    echo "5) Check installations"
    echo "6) Exit"
    echo ""
    read -p "Select option [1-6]: " choice

    case $choice in
        1)
            install_svls
            ;;
        2)
            install_slang_server
            ;;
        3)
            install_verible
            ;;
        4)
            install_svls
            install_slang_server
            install_verible
            ;;
        5)
            check_installations
            ;;
        6)
            exit 0
            ;;
        *)
            log_error "Invalid option"
            ;;
    esac
}

# Ensure install directory is in PATH
ensure_path() {
    if [[ ":$PATH:" != *":$INSTALL_DIR:"* ]]; then
        log_warning "$INSTALL_DIR is not in PATH"
        log_info "Add to your shell profile (.bashrc, .zshrc, etc.):"
        echo ""
        echo "    export PATH=\"\$HOME/.local/bin:\$PATH\""
        echo ""
    fi
}

# Main execution
main() {
    log_info "Platform: $(uname -s)/$(uname -m)"
    log_info "Install directory: $INSTALL_DIR"
    echo ""

    # Create install directory
    mkdir -p "$INSTALL_DIR"

    if [[ $# -eq 0 ]]; then
        # Interactive mode
        while true; do
            show_menu
            echo ""
            read -p "Continue? [Y/n]: " cont
            case $cont in
                [Nn]*)
                    break
                    ;;
            esac
        done
    else
        # Command-line mode
        case "$1" in
            svls)
                install_svls
                ;;
            slang|slang-server)
                install_slang_server
                ;;
            verible)
                install_verible
                ;;
            all)
                install_svls
                install_slang_server
                install_verible
                ;;
            check)
                check_installations
                ;;
            *)
                log_error "Unknown command: $1"
                echo "Usage: $0 [svls|slang|verible|all|check]"
                exit 1
                ;;
        esac
    fi

    echo ""
    ensure_path

    log_success "Installation complete!"
}

main "$@"

#!/bin/bash
# Install SystemVerilog Language Server
# Supports: svls, slang-server, verible

set -e

INSTALL_DIR="${INSTALL_DIR:-$HOME/.local/bin}"
LSP_TYPE="${1:-svls}"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
print_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

detect_platform() {
  OS=$(uname -s | tr '[:upper:]' '[:lower:]')
  ARCH=$(uname -m)

  case "$ARCH" in
    x86_64) ARCH="x64" ;;
    aarch64|arm64) ARCH="arm64" ;;
    *) print_error "Unsupported architecture: $ARCH"; exit 1 ;;
  esac

  echo "${OS}-${ARCH}"
}

install_svls() {
  print_info "Installing svls (SystemVerilog Language Server)..."

  if command -v cargo &> /dev/null; then
    cargo install svls
    print_info "svls installed successfully via cargo"
  else
    print_error "Rust/Cargo not found. Install from: https://rustup.rs/"
    exit 1
  fi
}

install_slang_server() {
  print_info "Installing slang-server..."

  PLATFORM=$(detect_platform)

  # Get latest release from GitHub
  RELEASE_URL="https://api.github.com/repos/MikePopoloski/slang/releases/latest"

  case "$PLATFORM" in
    linux-x64)
      ASSET_PATTERN="slang-linux-x64"
      ;;
    darwin-x64|darwin-arm64)
      ASSET_PATTERN="slang-macos"
      ;;
    *)
      print_error "Unsupported platform: $PLATFORM"
      print_info "Please build from source: https://github.com/MikePopoloski/slang"
      exit 1
      ;;
  esac

  print_info "Downloading slang for $PLATFORM..."

  DOWNLOAD_URL=$(curl -s "$RELEASE_URL" | grep -o "https://.*${ASSET_PATTERN}.*\.tar\.gz" | head -1)

  if [ -z "$DOWNLOAD_URL" ]; then
    print_warn "Could not find pre-built binary. Trying to build from source..."
    install_slang_from_source
    return
  fi

  TMP_DIR=$(mktemp -d)
  cd "$TMP_DIR"

  curl -L -o slang.tar.gz "$DOWNLOAD_URL"
  tar -xzf slang.tar.gz

  mkdir -p "$INSTALL_DIR"

  # Find and copy binaries
  find . -name "slang" -type f -executable -exec cp {} "$INSTALL_DIR/" \;
  find . -name "slang-server" -type f -executable -exec cp {} "$INSTALL_DIR/" \; 2>/dev/null || true

  cd -
  rm -rf "$TMP_DIR"

  print_info "slang installed to $INSTALL_DIR"
  print_info "Make sure $INSTALL_DIR is in your PATH"
}

install_slang_from_source() {
  print_info "Building slang from source..."

  if ! command -v cmake &> /dev/null; then
    print_error "CMake not found. Please install CMake first."
    exit 1
  fi

  TMP_DIR=$(mktemp -d)
  cd "$TMP_DIR"

  git clone --depth 1 https://github.com/MikePopoloski/slang.git
  cd slang

  cmake -B build
  cmake --build build -j$(nproc 2>/dev/null || sysctl -n hw.ncpu)

  mkdir -p "$INSTALL_DIR"
  cp build/bin/slang "$INSTALL_DIR/"

  cd -
  rm -rf "$TMP_DIR"

  print_info "slang built and installed to $INSTALL_DIR"
}

install_verible() {
  print_info "Installing Verible..."

  PLATFORM=$(detect_platform)
  RELEASE_URL="https://api.github.com/repos/chipsalliance/verible/releases/latest"

  case "$PLATFORM" in
    linux-x64)
      ASSET_PATTERN="verible.*linux.*x86_64"
      ;;
    darwin-x64)
      ASSET_PATTERN="verible.*darwin.*x86_64"
      ;;
    darwin-arm64)
      ASSET_PATTERN="verible.*darwin.*arm64"
      ;;
    *)
      print_error "Unsupported platform: $PLATFORM"
      exit 1
      ;;
  esac

  DOWNLOAD_URL=$(curl -s "$RELEASE_URL" | grep -oE "https://[^\"]*${ASSET_PATTERN}[^\"]*\.tar\.gz" | head -1)

  if [ -z "$DOWNLOAD_URL" ]; then
    print_error "Could not find Verible release for $PLATFORM"
    exit 1
  fi

  TMP_DIR=$(mktemp -d)
  cd "$TMP_DIR"

  print_info "Downloading from $DOWNLOAD_URL"
  curl -L -o verible.tar.gz "$DOWNLOAD_URL"
  tar -xzf verible.tar.gz

  mkdir -p "$INSTALL_DIR"

  # Find and copy the language server
  find . -name "verible-verilog-ls" -type f -exec cp {} "$INSTALL_DIR/" \;
  find . -name "verible-verilog-lint" -type f -exec cp {} "$INSTALL_DIR/" \;
  find . -name "verible-verilog-format" -type f -exec cp {} "$INSTALL_DIR/" \;

  chmod +x "$INSTALL_DIR"/verible-*

  cd -
  rm -rf "$TMP_DIR"

  print_info "Verible installed to $INSTALL_DIR"
}

check_installed() {
  print_info "Checking installed SystemVerilog LSP servers..."
  echo ""

  if command -v svls &> /dev/null; then
    echo -e "  ${GREEN}✓${NC} svls: $(which svls)"
  else
    echo -e "  ${RED}✗${NC} svls: not installed"
  fi

  if command -v slang-server &> /dev/null; then
    echo -e "  ${GREEN}✓${NC} slang-server: $(which slang-server)"
  else
    echo -e "  ${RED}✗${NC} slang-server: not installed"
  fi

  if command -v verible-verilog-ls &> /dev/null; then
    echo -e "  ${GREEN}✓${NC} verible-verilog-ls: $(which verible-verilog-ls)"
  else
    echo -e "  ${RED}✗${NC} verible-verilog-ls: not installed"
  fi

  echo ""
}

usage() {
  echo "Usage: $0 [svls|slang|verible|check]"
  echo ""
  echo "Options:"
  echo "  svls     Install svls (requires Rust/Cargo)"
  echo "  slang    Install slang-server"
  echo "  verible  Install Verible tools"
  echo "  check    Check installed servers"
  echo ""
  echo "Environment:"
  echo "  INSTALL_DIR  Installation directory (default: ~/.local/bin)"
}

case "$LSP_TYPE" in
  svls)
    install_svls
    ;;
  slang|slang-server)
    install_slang_server
    ;;
  verible)
    install_verible
    ;;
  check)
    check_installed
    ;;
  -h|--help)
    usage
    ;;
  *)
    print_error "Unknown LSP type: $LSP_TYPE"
    usage
    exit 1
    ;;
esac

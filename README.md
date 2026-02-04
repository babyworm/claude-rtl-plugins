# Claude RTL Plugins

Claude Code를 위한 RTL(Register Transfer Level) 개발 플러그인 모음입니다.
SystemVerilog/Verilog LSP 지원을 통해 하드웨어 설계 코드에 대한 고급 코드 인텔리전스를 제공합니다.

## 🎯 Overview

이 저장소는 Claude Code에서 SystemVerilog/Verilog를 위한 **두 가지 LSP 통합 방식**을 제공합니다:

| 방식 | 패키지 | 설명 |
|------|--------|------|
| **네이티브 LSP 플러그인** | `systemverilog-lsp` | Claude Code의 네이티브 LSP 기능 활용 |
| **MCP 서버** | `slang-lsp-claude` | MCP 도구로 LSP 기능 노출 |

### LSP 서버 비교

| 서버 | 설치 방식 | 특징 | 권장 대상 |
|------|----------|------|----------|
| **Verible** (권장) | Binary 다운로드 | 별도 toolchain 불필요, Google/CHIPS 지원 | 대부분의 사용자 |
| **slang-server** | 소스 빌드 (CMake 필요) | IEEE 1800-2017 완전 준수, 가장 정확 | 정확성이 중요한 경우 |
| **svls** | cargo install | 가볍고 빠름 | Rust 사용자 |

---

## 📦 빠른 시작

### 💡 Claude에게 설치 요청하기

Claude Code에서 다음과 같이 요청하면 자동으로 설치를 진행합니다:

```
"SystemVerilog LSP 설치해줘"
"이 README 보고 verible 설치해줘"
"./scripts/install-lsp.sh 실행해서 LSP 설치해줘"
```

> Claude는 `CLAUDE.md`의 설치 지침을 참고하여 자동으로 설치 과정을 수행합니다.

---

### Step 1: 저장소 클론 및 빌드

```bash
# 저장소 클론
git clone https://github.com/babyworm/claude-rtl-plugins.git
cd claude-rtl-plugins

# pnpm 설치 (없는 경우)
npm install -g pnpm

# 의존성 설치 및 빌드
pnpm install
pnpm build
```

### Step 2: SystemVerilog LSP 서버 설치

세 가지 LSP 서버 중 하나를 선택하여 설치합니다:

#### Option A: Verible (권장 - Pre-built binary)

별도 toolchain 없이 binary만 다운로드하면 됩니다.

```bash
# 스크립트로 자동 설치 (GitHub에서 binary 다운로드)
./scripts/install-lsp.sh verible

# 설치 확인
verible-verilog-ls --version
```

> 💡 이미 설치되어 있다면 이 단계를 건너뛰세요: `which verible-verilog-ls`

#### Option B: slang-server (가장 정확함)

IEEE 1800-2017 완전 준수. **CMake가 필요합니다** (최신 버전은 pre-built binary 미제공).

```bash
# CMake 설치 확인
cmake --version

# 스크립트로 설치 (소스에서 빌드)
./scripts/install-lsp.sh slang
```

> ⚠️ 빌드에 시간이 소요됩니다. 빠른 설치가 필요하면 Verible을 권장합니다.

#### Option C: svls (Rust 사용자용)

Rust toolchain이 있는 경우 가장 간단합니다.

```bash
# Rust가 필요합니다
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env

# svls 설치
cargo install svls

# 설치 확인
svls --version
```

#### 설치 확인

```bash
# 모든 LSP 서버 상태 확인
./scripts/install-lsp.sh check
```

---

## 🔌 Claude Code에 설치하기

### 방법 1: 네이티브 LSP 플러그인 (권장)

Claude Code의 내장 LSP 지원을 활용하는 방식입니다.

#### Step 1: 플러그인 디렉토리에 복사

```bash
# Claude Code 플러그인 디렉토리 생성 (없는 경우)
mkdir -p ~/.claude/plugins/local

# systemverilog-lsp 플러그인 복사
cp -r packages/systemverilog-lsp ~/.claude/plugins/local/
```

#### Step 2: Claude Code 재시작

```bash
# Claude Code 종료 후 재시작
# 또는 새 터미널에서
claude
```

#### Step 3: 동작 확인

Claude Code에서 `.sv` 또는 `.v` 파일을 열면 LSP 기능이 자동으로 활성화됩니다.

```bash
# 테스트용 파일 생성
cat > test.sv << 'EOF'
module counter (
  input  logic clk,
  input  logic rst_n,
  output logic [7:0] count
);
  always_ff @(posedge clk or negedge rst_n) begin
    if (!rst_n)
      count <= 8'b0;
    else
      count <= count + 1;
  end
endmodule
EOF

# Claude Code에서 열기
claude test.sv
```

---

### 방법 2: oh-my-claudecode 패치 (OMC 사용자용)

oh-my-claudecode를 사용하는 경우, 기존 LSP 인프라에 SystemVerilog를 추가할 수 있습니다.

#### Step 1: oh-my-claudecode 설치 확인

```bash
# OMC 설치 경로 확인
ls ~/.claude/plugins/marketplaces/omc
```

#### Step 2: 패치 적용

```bash
# 패치 스크립트 실행
./packages/slang-lsp-claude/scripts/patch-omc.sh
```

#### Step 3: 확인

패치가 적용되면 oh-my-claudecode의 LSP 도구들이 SystemVerilog 파일에서도 작동합니다:

- `lsp_diagnostics` - 에러/경고 확인
- `lsp_hover` - 심볼 정보
- `lsp_goto_definition` - 정의로 이동
- `lsp_find_references` - 참조 찾기

---

### 방법 3: MCP 서버로 사용

MCP(Model Context Protocol)를 통해 LSP 기능을 도구로 노출하는 방식입니다.

#### Step 1: MCP 서버 설정

Claude Code 설정 파일에 MCP 서버를 추가합니다:

**~/.claude/settings.json** (또는 프로젝트의 **.claude/settings.json**):

```json
{
  "mcpServers": {
    "slang-lsp": {
      "command": "node",
      "args": ["/path/to/claude-rtl-plugins/packages/slang-lsp-claude/dist/index.js"],
      "env": {}
    }
  }
}
```

> ⚠️ `/path/to/claude-rtl-plugins`를 실제 경로로 변경하세요.

#### Step 2: 절대 경로 확인

```bash
# 절대 경로 출력
echo "$(pwd)/packages/slang-lsp-claude/dist/index.js"
```

#### Step 3: Claude Code 재시작

```bash
claude
```

#### Step 4: MCP 도구 확인

Claude Code에서 다음 도구들을 사용할 수 있습니다:

| 도구 | 설명 | 예시 |
|------|------|------|
| `sv_diagnostics` | 파일 진단 | `sv_diagnostics uri="file:///path/to/file.sv"` |
| `sv_hover` | 심볼 정보 | `sv_hover uri="..." line=10 character=5` |
| `sv_definition` | 정의 위치 | `sv_definition uri="..." line=10 character=5` |
| `sv_references` | 참조 찾기 | `sv_references uri="..." line=10 character=5` |
| `sv_completion` | 자동완성 | `sv_completion uri="..." line=10 character=5` |
| `sv_symbols` | 심볼 검색 | `sv_symbols query="counter"` |

---

## 📁 프로젝트 설정

SystemVerilog 프로젝트의 설정을 커스터마이즈하려면 프로젝트 루트에 설정 파일을 생성합니다.

### .slang-lsp.json

```json
{
  "serverPath": "/usr/local/bin/svls",
  "project": {
    "includePaths": [
      "./include",
      "./src",
      "./rtl"
    ],
    "defines": {
      "SYNTHESIS": "1",
      "FPGA_TARGET": "XILINX"
    },
    "sources": [
      "**/*.sv",
      "**/*.svh",
      "**/*.v",
      "**/*.vh"
    ]
  },
  "lsp": {
    "diagnosticSeverity": "warning",
    "maxCompletionItems": 100
  }
}
```

### 설정 옵션

| 옵션 | 설명 | 기본값 |
|------|------|--------|
| `serverPath` | LSP 서버 바이너리 경로 | 자동 감지 |
| `project.includePaths` | include 디렉토리 | `[]` |
| `project.defines` | 전처리기 정의 | `{}` |
| `project.sources` | 소스 파일 패턴 | `["**/*.sv", "**/*.svh"]` |
| `lsp.diagnosticSeverity` | 최소 진단 레벨 | `"warning"` |
| `lsp.maxCompletionItems` | 최대 자동완성 항목 | `100` |

---

## 🔧 문제 해결

### LSP가 작동하지 않는 경우

1. **LSP 서버 설치 확인**
   ```bash
   ./scripts/install-lsp.sh check
   ```

2. **PATH 확인**
   ```bash
   which svls
   # 또는
   which slang-server
   ```

3. **수동 테스트**
   ```bash
   # svls 테스트
   echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' | svls
   ```

### MCP 서버가 연결되지 않는 경우

1. **빌드 확인**
   ```bash
   pnpm build
   ls packages/slang-lsp-claude/dist/index.js
   ```

2. **수동 실행 테스트**
   ```bash
   node packages/slang-lsp-claude/dist/index.js
   # Ctrl+C로 종료
   ```

3. **설정 경로 확인**
   - settings.json의 경로가 절대 경로인지 확인
   - 따옴표와 이스케이프 문자 확인

### 진단이 표시되지 않는 경우

1. **include 경로 확인**
   - `.slang-lsp.json`에 올바른 include 경로가 설정되어 있는지 확인

2. **파일 확장자 확인**
   - `.sv`, `.svh`, `.v`, `.vh` 확장자인지 확인

---

## 📊 패키지 구조

```
claude-rtl-plugins/
├── packages/
│   ├── shared/                    # 공유 유틸리티
│   │   └── src/
│   │       ├── types/             # LSP 타입 정의
│   │       ├── utils/             # 유틸리티 함수
│   │       └── logger/            # 로깅 시스템
│   │
│   ├── systemverilog-lsp/         # 🔌 네이티브 LSP 플러그인
│   │   ├── .claude-plugin/
│   │   │   └── plugin.json        # 플러그인 메타데이터
│   │   ├── .lsp.json              # LSP 서버 설정
│   │   └── README.md
│   │
│   └── slang-lsp-claude/          # 🔧 MCP 서버
│       ├── src/
│       │   ├── server/            # MCP 서버 구현
│       │   │   └── tools/         # 6개 MCP 도구
│       │   ├── lsp-client/        # LSP 클라이언트
│       │   └── config/            # 설정 관리
│       ├── patches/               # OMC 패치 파일
│       └── scripts/               # 유틸리티 스크립트
│
├── scripts/
│   ├── install-lsp.sh             # LSP 서버 설치 스크립트
│   └── patch-omc.sh               # OMC 패치 스크립트
│
├── docs/
│   ├── getting-started.md
│   └── architecture.md
│
└── README.md
```

---

## 🛠️ 개발

### 빌드

```bash
pnpm install
pnpm build
```

### 테스트

```bash
pnpm test
```

### 린트

```bash
pnpm lint
pnpm format
```

---

## 📚 관련 프로젝트

- [slang](https://github.com/MikePopoloski/slang) - SystemVerilog 컴파일러/파서
- [slang-server](https://hudson-trading.github.io/slang-server/) - Slang 기반 LSP
- [svls](https://github.com/dalance/svls) - Rust로 작성된 SystemVerilog LSP
- [Verible](https://github.com/chipsalliance/verible) - Google/CHIPS Alliance의 SV 도구
- [oh-my-claudecode](https://github.com/Yeachan-Heo/oh-my-claudecode) - Claude Code 확장 플러그인

---

## 📄 License

MIT

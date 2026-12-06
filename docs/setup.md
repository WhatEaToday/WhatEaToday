# 개발 환경 세팅

처음 한 번만 하면 된다. **역할에 따라 필요한 게 다르다.**

| 역할 | 필요한 것 | 걸리는 시간 |
|---|---|---|
| **프론트엔드** | Node.js, npm 11, Git | **5~10분** → [프론트엔드 빠른 시작](#프론트엔드-빠른-시작-docker-없이) |
| **백엔드** | 위 + Docker(또는 PostgreSQL) | 30분~1시간 → [Windows](#백엔드-전체-세팅-windows) / [Mac](#백엔드-전체-세팅-mac) |

프론트는 가짜 데이터로 화면을 만들기 때문에 **서버와 DB를 켤 필요가 없다.** 실제 서버 데이터가 필요해지면(2주차) 배포된 서버 주소를 쓴다([배포](deploy.md)). 내 PC에서 서버까지 돌려 보고 싶을 때만 백엔드 세팅을 한다.

- [프론트엔드 빠른 시작 (Docker 없이)](#프론트엔드-빠른-시작-docker-없이)
- [백엔드 전체 세팅: Windows](#백엔드-전체-세팅-windows)
- [백엔드 전체 세팅: Mac](#백엔드-전체-세팅-mac)
- [잘 안 될 때](#잘-안-될-때)
- [매일 하는 법](#매일-하는-법)
- [앱(Expo)으로 세팅했던 사람: 웹으로 바뀐 뒤 정리](#앱expo으로-세팅했던-사람-웹으로-바뀐-뒤-정리)

---

## 프론트엔드 빠른 시작 (Docker 없이)

모든 명령은 **VS Code 터미널**(메뉴 **터미널 → 새 터미널**)에 붙여 넣는다.

### Windows

```powershell
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Git.Git -e
```
설치가 끝나면 **VS Code를 완전히 껐다 켜고**:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
npm install -g npm@11
```
첫 줄에서 "변경하시겠습니까?"가 나오면 **Y**. 그다음 아래를 통째로 붙여 넣는다.

```powershell
$dir = "$env:USERPROFILE\WhatEaToday-dev"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Set-Location $dir
if (-not (Test-Path WhatEaToday)) { git clone https://github.com/WhatEaToday/WhatEaToday.git }
Set-Location WhatEaToday
if (-not (Test-Path apps\server\.env)) { Copy-Item .env.example apps\server\.env }
npm install
npm run dev:web
```

### Mac

```bash
brew install node git
npm install -g npm@11
mkdir -p ~/WhatEaToday-dev && cd ~/WhatEaToday-dev
git clone https://github.com/WhatEaToday/WhatEaToday.git
cd WhatEaToday
cp .env.example apps/server/.env
npm install
npm run dev:web
```

### 확인
- 브라우저에서 http://localhost:5173 → 탭 4개(홈·내 냉장고·추천·장보기)가 보이면 끝. 데이터는 가짜 데이터다.
- `apps/server/.env`를 복사하는 이유: `npm install` 중에 서버 쪽 준비 작업이 이 파일을 읽는다. 서버를 켜지는 않는다.
- 폰으로 보기: PC와 같은 와이파이에서 폰 브라우저로 `http://<PC IP>:5173`. 잘 안 되면 PR마다 생기는 [미리보기 주소](deploy.md#pr-미리보기)로 본다.

---

## 백엔드 전체 세팅: Windows

모든 명령은 **VS Code 터미널**(메뉴 **터미널 → 새 터미널**, 단축키 `` Ctrl+` ``)에 붙여 넣고 Enter를 누른다. "관리자"라고 적힌 단계만 다른 창을 쓴다.

### 1. 프로그램 설치

```powershell
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Git.Git -e
winget install --id Docker.DockerDesktop -e
```

- "변경을 허용하시겠습니까?" 창이 뜨면 **예**.
- 이미 설치된 것은 건너뛴다.
- `winget`이 없다고 나오면 Microsoft Store에서 **앱 설치 관리자(App Installer)** 를 설치한다.

설치가 끝나면 **VS Code를 완전히 껐다 켠다**(새로 설치한 프로그램을 인식시키려고).

### 2. npm 실행 허용, npm 11로 올리기

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```
"변경하시겠습니까?"에 **Y**. 이걸 안 하면 `npm`이 "스크립트를 실행할 수 없으므로" 오류로 막힌다.

```powershell
npm install -g npm@11
```

### 3. Docker가 쓰는 윈도우 기능 켜기 (관리자)

1. 윈도우 키 → `powershell` 입력 → **Windows PowerShell** 오른쪽 클릭 → **관리자 권한으로 실행**
2. 아래 두 줄을 붙여 넣는다.
   ```powershell
   Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -NoRestart
   Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -NoRestart
   ```
3. **윈도우를 재시작**한다. (Docker만 다시 켜서는 안 된다)
4. 재시작 후 **Docker Desktop**을 실행해서 왼쪽 아래가 **Engine running**(초록)인지 본다. WSL 업데이트를 하라고 하면 관리자 PowerShell에서 `wsl --update`.

### 4. 설치 확인

```powershell
node -v; npm -v; git --version; docker --version
```

| 나와야 하는 것 |
|---|
| `v22` 이상 / `11.x` / `git version ...` / `Docker version ...` |

### 5. 프로젝트 받고 실행 (한 번에)

Docker Desktop이 **Engine running**인 상태에서 아래를 **통째로** 붙여 넣는다.

```powershell
$ErrorActionPreference = 'Stop'
$dir = "$env:USERPROFILE\WhatEaToday-dev"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Set-Location $dir
if (-not (Test-Path WhatEaToday)) { git clone https://github.com/WhatEaToday/WhatEaToday.git }
Set-Location WhatEaToday
if (-not (Test-Path apps\server\.env)) { Copy-Item .env.example apps\server\.env }
npm install;            if ($LASTEXITCODE) { throw 'npm install 실패' }
npm run db:up;          if ($LASTEXITCODE) { throw 'DB 실행 실패: Docker Desktop이 Engine running인지 확인' }
Start-Sleep -Seconds 5
npm run db:migrate;     if ($LASTEXITCODE) { throw 'DB 마이그레이션 실패' }
npm run typecheck;      if ($LASTEXITCODE) { throw '타입 검사 실패' }
Write-Host "`n세팅 완료: $dir\WhatEaToday" -ForegroundColor Green
npm run dev:server
```

- 깃허브 로그인 창이 뜨면 로그인한다.
- 프로젝트는 `C:\Users\<이름>\WhatEaToday-dev\WhatEaToday`에 생긴다. 중간에 멈춰도 다시 붙여 넣으면 끝난 단계는 건너뛴다.
- 마지막에 `Nest application successfully started`가 나오면 [확인](#백엔드-세팅-확인)으로.

---

## 백엔드 전체 세팅: Mac

모든 명령은 **VS Code 터미널**에 붙여 넣는다.

### 1. 프로그램 설치

[Homebrew](https://brew.sh)가 없으면 먼저 설치한 뒤:

```bash
brew install node git
brew install --cask docker
npm install -g npm@11
```

**Docker** 앱을 한 번 실행해서 메뉴 막대의 고래 아이콘이 **Engine running**이 될 때까지 기다린다.

> **Docker가 안 깔리거나 안 켜지면** Docker 대신 PostgreSQL을 직접 설치해도 된다. 아래 [Docker 없이: PostgreSQL 직접 설치](#docker-없이-postgresql-직접-설치)를 보고, 3단계에서 `npm run db:up`만 빼고 진행한다.

### 2. 설치 확인

```bash
node -v && npm -v && git --version && docker --version
```

### 3. 프로젝트 받고 실행

```bash
mkdir -p ~/WhatEaToday-dev && cd ~/WhatEaToday-dev
git clone https://github.com/WhatEaToday/WhatEaToday.git
cd WhatEaToday
cp .env.example apps/server/.env
npm install
npm run db:up
sleep 5
npm run db:migrate
npm run db:seed
# 레시피는 db:seed가 recipes.json에서 넣는다 (식품안전나라 키 필요 없음)
npm run typecheck
npm run dev:server
```

### Docker 없이: PostgreSQL 직접 설치

서버는 `apps/server/.env`의 `DATABASE_URL`(`whateatoday` 사용자, 비밀번호 `whateatoday`, DB `whateatoday`, 포트 5432)로 접속한다. 직접 설치한 PostgreSQL에 **같은 사용자와 DB를 만들어 주면** Docker와 똑같이 동작한다.

1. 설치하고 켜기 (Homebrew)
   ```bash
   brew install postgresql@17
   brew services start postgresql@17
   echo 'export PATH="$(brew --prefix postgresql@17)/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc
   ```
   이미 다른 방법(Postgres.app, 공식 설치 파일)으로 설치했다면 이 단계는 건너뛰고, PostgreSQL이 켜져 있는지만 확인한다.

2. 프로젝트용 사용자와 DB 만들기 (한 번만)
   ```bash
   psql postgres -c "CREATE USER whateatoday WITH PASSWORD 'whateatoday' CREATEDB;"
   psql postgres -c "CREATE DATABASE whateatoday OWNER whateatoday;"
   ```
   - `CREATEDB` 권한이 있어야 `npm run db:migrate`가 동작한다(Prisma가 검사용 임시 DB를 만든다).
   - `psql: command not found`면 1번의 PATH 설정을 했는지, `role "postgres" does not exist` 같은 오류면 `psql postgres` 대신 `psql -d postgres -U $(whoami)`로 해 본다.
   - 설치할 때 정한 관리자 비밀번호를 물으면 그 비밀번호를 넣는다.

3. 연결 확인
   ```bash
   psql "postgresql://whateatoday:whateatoday@localhost:5432/whateatoday" -c "SELECT 1;"
   ```
   `1`이 나오면 된다. 이후 3단계에서 `npm run db:up` 줄만 빼고 실행한다.

- 버전은 Docker와 같은 17을 권장한다. 14 이상이면 대부분 문제없다.
- 매일 할 때는 `npm run db:up` 대신 PostgreSQL이 켜져 있는지만 확인한다(`brew services list`).

---

## 백엔드 세팅 확인

1. 브라우저에서 http://localhost:3000/ingredient-masters?q=계란 → 계란이 나오면 서버·DB 정상 (로그인 없이 되는 자동완성 API)
2. http://localhost:3000/docs → API 목록(Swagger)
3. 터미널 오른쪽 위 **+** 로 새 터미널을 열고(서버는 켜 둔 채):
   ```bash
   npm run dev:web
   ```
   브라우저에서 http://localhost:5173 → 탭 4개(홈·내 냉장고·추천·장보기)가 보이면 끝.
4. 폰으로 보려면 PC와 **같은 와이파이**에서 폰 브라우저로 `http://<PC IP>:5173`을 연다. 터미널에 `Network:`로 나오는 주소다. 처음에 윈도우 방화벽이 Node.js 허용을 물으면 **개인 네트워크 허용**.
5. VS Code **파일 → 폴더 열기**로 `WhatEaToday` 폴더를 연다.

---

## 잘 안 될 때

| 증상 | 원인 | 해결 |
|---|---|---|
| `npm : 이 시스템에서 스크립트를 실행할 수 없으므로 ... npm.ps1` | 윈도우 실행 정책 | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` 후 Y |
| `'docker' 용어가 ... 인식되지 않습니다` | Docker 미설치 또는 VS Code를 안 껐다 켬 | Docker 설치 → VS Code 재시작 |
| Docker 화면에 **Virtual Machine Platform is not enabled** | 윈도우 기능 꺼짐 | [백엔드 Windows 3단계](#3-docker가-쓰는-윈도우-기능-켜기-관리자) 후 **윈도우 재시작** |
| Docker 화면에 **Virtualization ... disabled** | BIOS 가상화 꺼짐 | BIOS에서 Intel VT-x / AMD SVM 켜기 (PC마다 방법이 달라 팀에 공유) |
| `Set-Location : ... 경로를 찾을 수 없습니다` | 폴더 없음 | 위 5단계 명령은 폴더를 자동으로 만든다. 예전 명령을 썼다면 5단계를 다시 붙여 넣기 |
| `npm install` 중 `Cannot read properties of null (reading 'edgesOut')` | npm 10 버그 | `npm install -g npm@11` |
| `npm install` 중 `PrismaConfigEnvError` | `.env` 없음 | `apps/server/.env`를 먼저 만든다 (`.env.example` 복사) |
| `DB 실행 실패` / 자동완성(`/ingredient-masters`)이 500 | DB가 안 켜짐 | Docker Desktop을 켜고 Engine running 확인 → `npm run db:up` |
| `port 5432 ... already in use` | PC에 PostgreSQL이 따로 설치돼 있음 | 그 PostgreSQL을 그대로 쓰려면 [Docker 없이](#docker-없이-postgresql-직접-설치)의 2단계로 사용자·DB를 만들고 `db:up`은 건너뛴다 |
| Mac에서 Docker가 설치·실행되지 않음 | 오래된 macOS, 회사 기기 정책 등 | [Docker 없이: PostgreSQL 직접 설치](#docker-없이-postgresql-직접-설치) |
| `password authentication failed for user "whateatoday"` | 직접 설치한 PostgreSQL에 사용자가 없거나 비밀번호가 다름 | [Docker 없이](#docker-없이-postgresql-직접-설치)의 2단계 다시 |
| 폰 브라우저에서 `http://<PC IP>:5173`이 안 열림 | 다른 와이파이, 윈도우 방화벽, 학교·카페 와이파이의 기기 간 차단 | 같은 와이파이인지 확인, 방화벽에서 Node.js 허용. 안 되면 PC 브라우저 개발자 도구의 휴대폰 화면 모드(F12 → 📱)로 확인 |
| 폰에서 실제 서버 데이터가 안 나옴 | 폰의 `localhost`는 폰 자신 | `apps/web/.env`에 `VITE_USE_MOCK=false`, `VITE_API_URL=http://<PC IP>:3000` |

위에 없는 오류는 **터미널에 나온 빨간 글자를 그대로 복사**해서 팀즈 개발 채널에 올린다.

---

## 매일 하는 법

1. (백엔드만) **Docker Desktop** 켜기 (PostgreSQL을 직접 설치했다면 켜져 있는지만 확인)
2. 최신 코드 받기
   ```bash
   git switch develop
   git pull
   npm install          # 다른 사람이 라이브러리를 추가했을 수 있음
   npm run db:migrate   # (서버를 켜는 사람만) 백엔드가 테이블을 바꿨을 수 있음
   npm run db:seed      # (서버를 켜는 사람만) 마스터 재료·레시피가 바뀌었을 수 있음
   ```
3. 작업 브랜치 만들기 (규칙은 [CONTRIBUTING.md](../CONTRIBUTING.md))
   ```bash
   git switch -c feat/12-ingredient-list
   ```
4. 프론트: `npm run dev:web` / 백엔드: `npm run dev:server` (서버와 웹을 같이 보려면 터미널 2개)
5. PR 올리기 전: `npm run typecheck && npm run lint && npm test`
6. 하루 끝엔 완성이 안 됐어도 `git push -u origin HEAD`

---

## 앱(Expo)으로 세팅했던 사람: 웹으로 바뀐 뒤 정리

12월 2일에 휴대폰 앱(Expo)에서 모바일 웹(React + Vite)으로 바꿨다([ADR-003](decisions/003-mobile-web.md)). 그 전에 세팅한 사람은 한 번만 정리한다.

### 지우면 안 되는 것
| 프로그램 | 이유 |
|---|---|
| **Docker Desktop** (또는 직접 설치한 PostgreSQL) | 앱 때문이 아니라 **서버의 DB** 때문에 설치한 것이다. 백엔드와 내 PC에서 서버를 켜 볼 사람은 그대로 둔다. 프론트만 한다면 지워도 개발에는 문제없다 |
| Node.js, npm 11, Git, VS Code | 웹 개발에 그대로 쓴다 |
| VS Code 확장 ESLint, Prettier, Prisma | 그대로 쓴다 |

### 지워도 되는 것
| 대상 | 지우는 법 |
|---|---|
| 휴대폰의 **Expo Go** 앱 | 휴대폰에서 앱 삭제. 이제 폰은 **브라우저**로 `http://<PC IP>:5173`을 연다 |
| VS Code 확장 **Expo Tools** | VS Code 왼쪽 확장 아이콘 → Expo Tools → 제거 |
| 터널 모드 때 설치된 **ngrok** | `npm uninstall -g @expo/ngrok` |
| Expo 캐시 폴더 | Windows `C:\Users\<이름>\.expo`, Mac `~/.expo` 폴더 삭제 (없으면 넘어간다) |
| **Expo 계정** | 그냥 둬도 된다. 지우려면 expo.dev → 설정 |

### 프로젝트 폴더 정리
`git pull`을 하면 Expo 코드는 지워지지만, 깃허브에 올라가지 않는 설치 파일(`node_modules`)과 캐시는 `apps/mobile` 폴더에 남는다. 한 번 지우고 다시 설치한다.

**Windows (VS Code 터미널)**
```powershell
cd $env:USERPROFILE\WhatEaToday-dev\WhatEaToday
git switch develop; git pull
Remove-Item -Recurse -Force apps\mobile
npm install
npm run dev:web
```

**Mac**
```bash
cd ~/WhatEaToday-dev/WhatEaToday
git switch develop && git pull
rm -rf apps/mobile
npm install
npm run dev:web
```

브라우저에서 http://localhost:5173 이 열리면 끝이다. `apps/mobile`을 지울 때 "찾을 수 없다"고 나오면 이미 없는 것이라 괜찮다.
`apps/web/.env`나 `apps/mobile/.env`에 `EXPO_PUBLIC_…`를 적어 두었다면 `VITE_API_URL`, `VITE_USE_MOCK`으로 이름을 바꿔 `apps/web/.env`에 옮긴다(없어도 가짜 데이터로 뜬다).

# VIP PENTHOUSE — 실사 일러스트·아이콘·BGM 자동 교체 규격 안내

본 프로젝트는 **코드 수정 없이** 아래 규격에 맞춘 PNG / WebP / MP3 파일을 지정 폴더에 넣기만 하면
기존 럭셔리 플레이스홀더에서 실사 에셋으로 **즉시 자동 로드·교체**됩니다.
(동일 파일명에 `.png`가 우선 적용되며, `.png`가 없을 경우 `.webp`를 자동 탐색합니다.)

---

## 1. 히로인 스탠딩 & 배경 (`assets/heroines/`)
- **권장 비율:** 스탠딩 `3:4` 세로형 투명 배경 PNG 또는 고해상도 WebP / 배경 `16:9` 또는 `3:4`

| 용도 | 파일명 규격 | 예시 |
|---|---|---|
| 시에나 스탠딩 (Stage 1~4) | `sienna_stage{1~4}.png` | `sienna_stage1.png`, `sienna_stage2.png`, `sienna_stage3.png`, `sienna_stage4.png` |
| 시에나 배경 | `sienna_bg.png` | `sienna_bg.png` |
| 아리아 스탠딩 (Stage 1~4) | `aria_stage{1~4}.png` | `aria_stage1.png` ~ `aria_stage4.png` |
| 아리아 배경 | `aria_bg.png` | `aria_bg.png` |
| 셀린 스탠딩 (Stage 1~4) | `celine_stage{1~4}.png` | `celine_stage1.png` ~ `celine_stage4.png` |
| 셀린 배경 | `celine_bg.png` | `celine_bg.png` |
| 히든 챕터 4인 일러스트 | `hidden_all.png` | `hidden_all.png` |

---

## 2. 머지 아이템 & 크로스 머지 아이콘 (`assets/items/`)
- **권장 비율:** `1:1` 정사각형 (256×256px 또는 512×512px 투명 배경 PNG/WebP)

| 구분 | 파일명 규격 | 대상 범위 |
|---|---|---|
| 트리 A (음료 · 7단계) | `a_{1~7}.png` | `a_1.png` ~ `a_7.png` |
| 트리 B (뷰티 · 7단계) | `b_{1~7}.png` | `b_1.png` ~ `b_7.png` |
| 트리 C (주얼리 · 8단계) | `c_{1~8}.png` | `c_1.png` ~ `c_8.png` |
| 트리 D (패션 소품 · 8단계) | `d_{1~8}.png` | `d_1.png` ~ `d_8.png` |
| 트리 E (스페셜 케어 · 9단계) | `e_{1~9}.png` | `e_1.png` ~ `e_9.png` |
| 트리 F (촬영/이벤트 소품 · 9단계) | `f_{1~9}.png` | `f_1.png` ~ `f_9.png` |
| 크로스 머지 (시크릿 키 & 크리스탈) | `cross_{key}.png` | `cross_sienna.png`, `cross_aria.png`, `cross_celine.png`, `cross_crystal.png` |
| 기억의 조각 (선택) | `cross_frag_{id}.png` | `cross_frag_sienna.png`, `cross_frag_aria.png`, `cross_frag_celine.png`, `cross_frag_pair.png` |
| 생성기 (선택) | `gen_{tree}.png` | `gen_a.png` ~ `gen_f.png` |
| 에너지 앰플 (선택) | `energy_{1~3}.png` | `energy_1.png` ~ `energy_3.png` |

---

## 3. 배경음악 BGM (`assets/audio/`)
- **파일명:** `assets/audio/bgm.mp3`
- 파일이 존재하면 플레이어의 첫 터치/클릭 직후 자동으로 루프 재생되며, 설정창에서 ON/OFF 및 볼륨 조절이 가능합니다.

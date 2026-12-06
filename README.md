[![Make.Fun — Make the best space exploration game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/AIVIETNAM-AIO-TPBINH/kham-pha-tinh-van/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/AIVIETNAM-AIO-TPBINH/kham-pha-tinh-van/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

[Make the best space exploration game on Make.Fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200?ref=hgft5h4j)

# KHÁM PHÁ TINH VÂN — Nebula Chart Expedition

Lái tàu qua một tinh vân, khảo sát 7 hành tinh, quét dị thường, thu quặng và dữ liệu trong
6 phút — nhiên liệu có hạn, về Trạm Sao Mai để tiếp nhiên liệu và sửa tàu. Hoàn thành cả 3
nhiệm vụ (khảo sát 4 hành tinh, thu 60 quặng, quét 6 dị thường) để thắng.

## Cách chơi

- **← ↑ ↓ → / WASD**: đẩy tàu (có quán tính — tàu trôi theo đà)
- **E**: quét / khai thác hành tinh hoặc dị thường trong tầm
- **Chuột**: chọn mục tiêu (đường vàng dẫn tới đó)
- **P**: tạm dừng — **Space**: bắt đầu / chơi lại

Hạ cánh chậm lên một hành tinh để khai thác (2,5 giây). Trạm Sao Mai tiếp nhiên liệu và sửa
tàu; Khí Tinh cho nhiên liệu; các hành tinh khác cho quặng hoặc dữ liệu. Hết nhiên liệu thì
tàu cứu hộ tới (−100 điểm, +50 nhiên liệu). Vành đai thiên thạch làm hỏng vỏ tàu.

## Cấu trúc

- `game/index.html` — khung trang, canvas 1280×720
- `game/src/config.js` — mọi con số chỉnh được: vật lý, hành tinh, nhiệm vụ
- `game/src/random.js` — RNG có seed (mulberry32)
- `game/src/system.js` — tạo hệ sao: hành tinh, dị thường, thiên thạch
- `game/src/ship.js` — vật lý tàu, hạ cánh, khai thác, va chạm, cứu hộ
- `game/src/scan.js` — quét và nhật ký khám phá
- `game/src/missions.js` — điểm và tiến độ nhiệm vụ
- `game/src/input.js` — bàn phím + chuột
- `game/src/render.js` — vẽ bản đồ sao, HUD, nhật ký, các màn hình
- `game/src/shots.js` — autopilot cho ảnh chụp `?shot=start|play|land|end`
- `game/src/expedition.js` — vòng đời chuyến thám hiểm
- `game/src/main.js` — khởi động, vòng lặp, các màn hình
- `main.ts` — chép `game/` + `screenshots/` ra `/output`, viết `dossier.json`
- `shots.json` — 4 ảnh chụp: bắt đầu, đang chơi, hạ cánh, kết thúc

## License

[MIT](./LICENSE)

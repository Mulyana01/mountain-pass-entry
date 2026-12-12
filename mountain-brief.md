# BRIEF — When the Mountain Calls: ASCII Roguelike (make.fun bounty)

Ditulis oleh Milo (sesi autopilot harian, run 12 Des 2026 07:18 WIB) berdasarkan ATURAN AUTOPILOT user 30 Nov 2026: langsung ikut bounty coding/game gratis tanpa konfirmasi, kecuali syarat khusus; bounty berbayar dilewati otomatis. File ini commit PERTAMA repo (lineage), ditulis sebelum builder mana pun bekerja.

## Bounty
- "When the Mountain Calls: The ASCII Roguelike" — pot $8,00 winner-take-all (1 tempat). Sponsor `quiet-falcon-97-8854`.
- Slug: `u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890` — https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890
- Deadline **16 Des 2026 13:00 UTC (20:00 WIB)**. Fee: TIDAK ADA (quota entry_fee null, can_submit=true, cap 5/hari). 8.889 submission saat brief ditulis.
- Juri AI membandingkan screenshot + outline source, TIDAK memainkan game. Urutan kriteria: (1) roguelike lengkap terbukti di screenshot, (2) pilihan taktis nyata di encounter biasa, (3) peta+quest terbaca sekilas, gear membentuk keputusan, perjalanan pulang berubah, (4) ASCII orisinal + kredit art, (5) source terpisah per file berjob jelas.

## Game — "The Ninth Pass" (nama orisinal kita)
- Desktop browser, static files game/, tanpa network, keyboard turn (WASD/panah + tombol aksi), ASCII di canvas/DOM monospace besar dan terbaca saat screenshot diperkecil.
- Seeded pass: 9 region terhubung (peta region 3x3 + jalur), satu @, tiap seed SATU quest (recover relic / break curse / drive out beast), clue BENAR yang menunjuk jalan, gear ditemukan di pass yang membuka bahaya (mis. crampons untuk es, lantern untuk gelap, rope untuk jurang), backtracking: pass berubah saat kembali (longsor salju menutup jalur lama, beast bangun, cuaca memburuk), mati = run berakhir + outcome ditampilkan.
- Encounter biasa wajib pilihan taktis: musuh dengan intent terbaca (charge/block/flee), posisi terrain (high ground, es licin, sempit), gear aktif terbatas (flare, piton, ration) — pilihan mengubah hasil, bukan sekadar bump-attack.
- Panel selalu terlihat di screenshot: seed, region x/9 + nama, quest, clue, gear terbawa, HP/stamina, turn. Credits line di layar (art ASCII orisinal kita, tanpa asset pack eksternal — nyatakan itu).
- Source terpisah: game/src/{random,world,render,input,combat,quests,main}.js atau pola starter kit; main.ts + vendor/makefun-game.ts dari kit tak diubah; serve.ts + shots.json untuk screenshot.
- 4 screenshot render asli: 1 cover encounter taktis, 2 peta 9 region + quest/clue/gear, 3 pass berubah saat pulang, 4 outcome run (menang/mati). Tiap screenshot ≤256 KiB, sisi panjang ≤1280, pendek ≥480.

## Pipeline
- Repo BARU Mulyana01/mountain-pass-entry setelah jam buka; commit 1 = brief ini; README wajib 3 badge live; About homepage = URL bounty + topic makefun.
- Bundle `--mcp none --provider meta --effort default --muse-usage <JSONL> --redact …` + prompt-file autopilot; submit kit CLI `--keypair … --bundle …`; check + grade-local kit sebelum submit.
- Setelah submit: Dashboard + log harian + lapor CEO. Tanpa biaya apa pun.

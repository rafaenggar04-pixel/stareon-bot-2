# Discord Verification Bot

Bot Discord sederhana untuk sistem verifikasi member baru.

## Fitur
- Member baru otomatis mendapatkan role `guest`.
- Bot otomatis membuat channel verifikasi privat untuk tiap member baru.
- Member baru mengisi form verifikasi (nama profil + jawaban pertanyaan).
- Jika jawaban benar:
  - member otomatis terverifikasi,
  - role `guest` dihapus,
  - role verified opsional ditambahkan,
  - channel verifikasi dihapus,
  - nickname Discord otomatis diganti sesuai nama di form.

## Setup
1. Install dependency:
   ```bash
   npm install
   ```
2. Salin environment:
   ```bash
   cp .env.example .env
   ```
3. Isi `.env`.
4. Jalankan bot:
   ```bash
   npm start
   ```

## Variabel `.env`
- `DISCORD_TOKEN` (wajib): token bot Discord.
- `GUEST_ROLE_ID` (wajib): role untuk member baru.
- `VERIFICATION_QUESTION` (wajib): pertanyaan di form.
- `VERIFICATION_ANSWER` (wajib): jawaban benar verifikasi.
- `VERIFIED_ROLE_ID` (opsional): role setelah lolos verifikasi.
- `VERIFICATION_CATEGORY_ID` (opsional): kategori tempat channel verifikasi dibuat.
- `STAFF_ROLE_ID` (opsional): role staff yang bisa melihat channel verifikasi.

## Permission bot yang dibutuhkan
- Manage Roles
- Manage Nicknames
- Manage Channels
- View Channels
- Send Messages
- Read Message History

## Catatan
- Bot menggunakan verifikasi berbasis jawaban yang harus cocok dengan `VERIFICATION_ANSWER`.
- Kalau ingin model tanya-jawab lebih kompleks (multi pertanyaan / simpan ke database), flow bisa dikembangkan lebih lanjut.

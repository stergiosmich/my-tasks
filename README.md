# Εργασίες

Προσωπική εφαρμογή εργασιών (Next.js + Neon + Vercel).

## Μεταβλητές στο Vercel (Settings → Environment Variables)
- `DATABASE_URL` – μπαίνει αυτόματα όταν συνδέσεις Neon από το Storage
- `APP_PASSWORD` – ο κωδικός εισόδου
- `SESSION_SECRET` – τυχαίο κείμενο
- `RESEND_API_KEY` – από resend.com
- `DIGEST_EMAIL` – το email που θα λαμβάνει το πρωινό μήνυμα (ίδιο με του λογαριασμού Resend)
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` – για τις ειδοποιήσεις
- `CRON_SECRET` – μυστικό για το cron
- `APP_URL` – το link της εφαρμογής
- `DIGEST_TIME` – προαιρετικό, προεπιλογή `08:30`

## Cron
Στο cron-job.org: κάθε 5 λεπτά, `GET https://<app>/api/cron?key=<CRON_SECRET>`.
Στέλνει τις υπενθυμίσεις (push) και μία φορά τη μέρα, από τις 08:30 ώρα Ελλάδας, το πρωινό email.

## iPhone
Άνοιξε το link στο Safari → Κοινοποίηση → «Προσθήκη στην οθόνη Αφετηρίας».
Μετά άνοιξε την εφαρμογή από το εικονίδιο → ⚙️ → «Ενεργοποίηση σε αυτή τη συσκευή».

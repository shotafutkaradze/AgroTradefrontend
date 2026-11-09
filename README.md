# Agrotrade Front

Agro Trade-ის თანამედროვე Vue 3 ვიზუალური პროტოტიპი.

```bash
npm install
npm run dev
```

## Production build და IIS-ზე განთავსება

```bash
npm ci
npm run build
```

სერვერზე გადაიტანეთ `dist` საქაღალდის შიგთავსი, `web.config`-ის ჩათვლით, და IIS საიტის physical path მიუთითეთ ამ ფაილების საქაღალდეზე. სერვერზე Node.js საჭირო არ არის.

IIS-ზე ჩართული უნდა იყოს Static Content, Default Document და დაყენებული Microsoft IIS URL Rewrite მოდული. `public/web.config` build-ის დროს ავტომატურად კოპირდება `dist/web.config`-ში და უზრუნველყოფს SPA მისამართების გახსნას/განახლებას.

აპლიკაცია გათვლილია დომენის root-ზე (`/`) განთავსებაზე. API მისამართი build-ის დროს იკითხება `VITE_API_URL`-დან; მიმდინარე `.env` იყენებს `https://api.fixtop.ge`-ს. `.env.development` მხოლოდ development რეჟიმს ეხება. Production API-ის შესაცვლელად შექმენით `.env.production`:

```dotenv
VITE_API_URL=https://your-api.example.com
```

ამის შემდეგ ხელახლა გაუშვით `npm run build`. API-ზე CORS-მა უნდა დაუშვას frontend-ის რეალური დომენი. `.env` ფაილები სერვერის საჯარო საქაღალდეში არ გადაიტანოთ.

// LOCAL TESTING ONLY — seeds the Firebase EMULATORS (never the live project) with an admin
// account, contact settings and sample listings so the site can be tried end-to-end.
//
//   npm run emulators          (terminal 1)
//   npm run seed:emulator      (terminal 2)
//
// Admin login for the emulator: admin@gcube.test / test1234

process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";
process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= "127.0.0.1:9199";

import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const projectId = "demo-gcube";
const bucketName = "demo-gcube.appspot.com";
initializeApp({ projectId, storageBucket: bucketName });
const db = getFirestore();
const auth = getAuth();
const bucket = getStorage().bucket(bucketName);

// --- admin user ---
let user;
try {
  user = await auth.getUserByEmail("admin@gcube.test");
} catch {
  user = await auth.createUser({ email: "admin@gcube.test", password: "test1234", emailVerified: true });
}
await db.doc(`admins/${user.uid}`).set({ email: user.email, createdAt: FieldValue.serverTimestamp() });

await db.doc("settings/public").set({
  whatsappNumber: "919000000000",
  email: "hello@example.com",
  businessHours: "Mon–Sat, 10:00 am – 7:00 pm",
  updatedAt: FieldValue.serverTimestamp(),
});

// --- placeholder product illustrations (SVG) ---
function laptopSvg(brand, model, hue, variant = 0) {
  const lid = `hsl(${hue} 12% ${variant ? 30 : 22}%)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F6F8"/><stop offset="1" stop-color="#E3E7EB"/></linearGradient>
  <linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 45% 35%)"/><stop offset="1" stop-color="hsl(${hue + 40} 50% 18%)"/></linearGradient></defs>
  <rect width="800" height="600" fill="url(#bg)"/>
  <ellipse cx="400" cy="492" rx="300" ry="16" fill="#0C1E2C" opacity=".08"/>
  ${variant === 0
    ? `<rect x="170" y="110" width="460" height="300" rx="14" fill="${lid}"/>
       <rect x="186" y="126" width="428" height="268" rx="4" fill="url(#scr)"/>
       <path d="M110 420h580l-30 60H140z" fill="#B9BFC5"/><rect x="110" y="414" width="580" height="10" rx="3" fill="#CBD0D4"/>
       <rect x="350" y="430" width="100" height="10" rx="5" fill="#9AA3AC"/>
       <text x="400" y="268" text-anchor="middle" font-family="Georgia,serif" font-size="34" font-weight="700" fill="#fff" opacity=".92">${brand}</text>
       <text x="400" y="304" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" fill="#fff" opacity=".7">${model}</text>`
    : `<path d="M200 140h400l40 300H160z" fill="${lid}"/><rect x="160" y="440" width="480" height="18" rx="6" fill="#9AA3AC"/>
       <text x="400" y="300" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-weight="700" fill="#A9ADB0">${brand}</text>`}
  <text x="24" y="584" font-family="Arial,sans-serif" font-size="14" fill="#6E7B88">Sample image — test data</text>
</svg>`;
}

const samples = [
  ["Dell", "Latitude 5420", { processorFamily: "Intel Core i5", processorModel: "1145G7", generation: "11th Gen", ramGb: 8, storageGb: 256, storageType: "NVMe SSD", displaySize: '14" Full HD', graphics: "Integrated Intel Iris Xe", os: "Windows 11 Pro" }, "Excellent", "available", true],
  ["HP", "EliteBook 840 G6", { processorFamily: "Intel Core i5", processorModel: "8365U", generation: "8th Gen", ramGb: 16, storageGb: 512, storageType: "SSD", displaySize: '14" Full HD', graphics: "Integrated Intel UHD 620", os: "Windows 11 Pro" }, "Very Good", "available", true],
  ["Lenovo", "ThinkPad T480", { processorFamily: "Intel Core i7", processorModel: "8650U", generation: "8th Gen", ramGb: 16, storageGb: 512, storageType: "NVMe SSD", displaySize: '14" Full HD', graphics: "Integrated Intel UHD 620", os: "Windows 10 Pro" }, "Good", "available", false],
  ["Dell", "Latitude 7490", { processorFamily: "Intel Core i7", processorModel: "8650U", generation: "8th Gen", ramGb: 16, storageGb: 256, storageType: "SSD", displaySize: '14"', graphics: "Integrated Intel UHD 620", os: "Windows 11 Pro" }, "Very Good", "sold", false],
  ["Lenovo", "ThinkPad E14 Gen 2", { processorFamily: "AMD Ryzen 5", processorModel: "4500U", generation: "Ryzen 4000", ramGb: 8, storageGb: 512, storageType: "NVMe SSD", displaySize: '14" Full HD', graphics: "Integrated AMD Radeon", os: "Windows 11 Home" }, "Excellent", "available", true],
  ["HP", "ProBook 450 G8", { processorFamily: "Intel Core i3", processorModel: "1115G4", generation: "11th Gen", ramGb: 8, storageGb: 256, storageType: "SSD", displaySize: '15.6"', graphics: "Integrated Intel UHD", os: "Windows 11 Pro" }, "Good", "available", false],
  ["Apple", "MacBook Air (M1, 2020)", { processorFamily: "Apple M1", ramGb: 8, storageGb: 256, storageType: "SSD", displaySize: '13.3" Retina', graphics: "Integrated 7-core GPU", os: "macOS" }, "Like New", "available", true],
  ["Dell", "Vostro 3500", { processorFamily: "Intel Core i5", processorModel: "1135G7", generation: "11th Gen", ramGb: 12, storageGb: 1024, storageType: "SSD + HDD", displaySize: '15.6" Full HD', graphics: "NVIDIA GeForce MX330", os: "Windows 10 Pro" }, "Fair", "available", false],
  ["Lenovo", "ThinkPad X1 Carbon Gen 7", { processorFamily: "Intel Core i7", processorModel: "10510U", generation: "10th Gen", ramGb: 16, storageGb: 512, storageType: "NVMe SSD", displaySize: '14" Full HD', graphics: "Integrated Intel UHD", os: "Windows 11 Pro" }, "Very Good", "available", false],
  ["HP", "EliteBook 830 G7", { processorFamily: "Intel Core i5", processorModel: "10310U", generation: "10th Gen", ramGb: 8, storageGb: 256, storageType: "NVMe SSD", displaySize: '13.3" Full HD', os: "Windows 11 Pro" }, "Very Good", "available", false],
  ["Dell", "Latitude 3410", { processorFamily: "Intel Core i3", processorModel: "10110U", generation: "10th Gen", ramGb: 8, storageGb: 256, storageType: "SSD", displaySize: '14"', os: "Windows 10 Pro" }, "Good", "available", false],
  ["Lenovo", "IdeaPad Slim 3", { processorFamily: "AMD Ryzen 3", processorModel: "5300U", generation: "Ryzen 5000", ramGb: 8, storageGb: 512, storageType: "NVMe SSD", displaySize: '15.6" Full HD', os: "Windows 11 Home" }, "Excellent", "available", false],
  ["Asus", "VivoBook 15", { processorFamily: "Intel Core i5", processorModel: "1035G1", generation: "10th Gen", ramGb: 8, storageGb: 512, storageType: "SSD", displaySize: '15.6" Full HD', os: "Windows 11 Home" }, "Good", "sold", false],
  ["Dell", "Inspiron 5502", { processorFamily: "Intel Core i7", processorModel: "1165G7", generation: "11th Gen", ramGb: 16, storageGb: 512, storageType: "NVMe SSD", displaySize: '15.6" Full HD', os: "Windows 11 Home" }, "Very Good", "available", false],
  ["HP", "Pavilion 14", { processorFamily: "Intel Core i5", processorModel: "1135G7", generation: "11th Gen", ramGb: 8, storageGb: 512, storageType: "SSD", displaySize: '14" Full HD', os: "Windows 11 Home" }, "Excellent", "available", false],
  ["Lenovo", "ThinkPad L490", { processorFamily: "Intel Core i5", processorModel: "8265U", generation: "8th Gen", ramGb: 8, storageGb: 256, storageType: "SSD", displaySize: '14"', os: "Windows 10 Pro" }, "Fair", "available", false],
];

const existing = await db.collection("products").get();
for (const d of existing.docs) await d.ref.delete();

let i = 0;
const featuredIds = {};
for (const [brand, model, specs, condition, availability, featured] of samples) {
  const ref = db.collection("products").doc();
  if (featured) featuredIds[ref.id] = true;
  const images = [];
  for (const variant of [0, 1]) {
    const path = `products/${ref.id}/sample${variant}.svg`;
    const file = bucket.file(path);
    await file.save(laptopSvg(brand, model, (i * 47) % 360, variant), { contentType: "image/svg+xml" });
    const url = `http://127.0.0.1:9199/v0/b/${bucketName}/o/${encodeURIComponent(path)}?alt=media`;
    images.push({ id: `s${variant}`, url, thumbUrl: url, path, thumbPath: path, isStock: variant === 1 });
  }
  const created = Timestamp.fromMillis(Date.now() - i * 86400000);
  await ref.set({
    category: "refurbished-laptops", brand, model, specs, condition,
    warranty: i % 3 === 0 ? "Manufacturer warranty until March 2027" : "",
    showWarranty: i % 3 === 0,
    description: `${brand} ${model} in ${condition.toLowerCase()} condition. Charger included. Ask us on WhatsApp for battery and testing details.`,
    images, status: "published", availability, featured,
    createdAt: created, updatedAt: created, publishedAt: created,
    soldAt: availability === "sold" ? created : null,
  });
  await db.doc(`products/${ref.id}/private/internal`).set({ purchasePrice: "20000", targetPrice: "26000", notes: "test" });
  await db.doc(`productStats/${ref.id}`).set({ brand, model, views: 0, enquiryClicks: 0 });
  i++;
  await db.doc("meta/featured").set({ ids: featuredIds, changed: ref.id, updatedAt: FieldValue.serverTimestamp() });
}

// one draft
const draft = db.collection("products").doc();
await draft.set({
  category: "refurbished-laptops", brand: "Acer", model: "TravelMate P214", specs: { processorFamily: "Intel Core i5", ramGb: 8, storageGb: 256, storageType: "SSD" },
  condition: "Good", images: [], status: "draft", availability: "available", featured: false,
  createdAt: Timestamp.now(), updatedAt: Timestamp.now(), publishedAt: null, soldAt: null,
});
await db.doc(`productStats/${draft.id}`).set({ brand: "Acer", model: "TravelMate P214", views: 0, enquiryClicks: 0 });

console.log(`Seeded ${samples.length} products + 1 draft. Admin: admin@gcube.test / test1234`);
process.exit(0);

import dotenv from 'dotenv';
import { db, pool } from './index.ts';
import { interests } from './schema.ts';

dotenv.config();

const CURATED_INTERESTS = [
  { slug: 'analog-film', label: 'Analog Film', category: 'Photography & Film', iconName: 'camera', sortOrder: 1 },
  { slug: 'street-photography', label: 'Street Photography', category: 'Photography & Film', iconName: 'aperture', sortOrder: 2 },
  { slug: 'portrait-lighting', label: 'Portrait Lighting', category: 'Photography & Film', iconName: 'sun', sortOrder: 3 },
  { slug: 'indie-cinema', label: 'Indie Cinema', category: 'Photography & Film', iconName: 'film', sortOrder: 4 },
  { slug: 'indie-rock', label: 'Indie Rock', category: 'Music', iconName: 'music', sortOrder: 5 },
  { slug: 'vinyl-collecting', label: 'Vinyl Collecting', category: 'Music', iconName: 'disc', sortOrder: 6 },
  { slug: 'electronic-beats', label: 'Electronic & Lo-Fi', category: 'Music', iconName: 'headphones', sortOrder: 7 },
  { slug: 'live-concerts', label: 'Live Concerts', category: 'Music', iconName: 'radio', sortOrder: 8 },
  { slug: 'graphic-design', label: 'Graphic Design', category: 'Art & Design', iconName: 'palette', sortOrder: 9 },
  { slug: 'illustration', label: 'Illustration & Zines', category: 'Art & Design', iconName: 'pen-tool', sortOrder: 10 },
  { slug: 'thrift-fashion', label: 'Thrift & Streetwear', category: 'Art & Design', iconName: 'shirt', sortOrder: 11 },
  { slug: 'ceramics', label: 'Ceramics & Craft', category: 'Art & Design', iconName: 'sparkles', sortOrder: 12 },
  { slug: 'cozy-games', label: 'Cozy & Indie Games', category: 'Gaming', iconName: 'gamepad-2', sortOrder: 13 },
  { slug: 'board-games', label: 'Board Games', category: 'Gaming', iconName: 'dice-5', sortOrder: 14 },
  { slug: 'retro-consoles', label: 'Retro Consoles', category: 'Gaming', iconName: 'joystick', sortOrder: 15 },
  { slug: 'esports', label: 'Competitive Gaming', category: 'Gaming', iconName: 'trophy', sortOrder: 16 },
  { slug: 'specialty-coffee', label: 'Specialty Coffee', category: 'Food & Lifestyle', iconName: 'coffee', sortOrder: 17 },
  { slug: 'home-cooking', label: 'Home Cooking', category: 'Food & Lifestyle', iconName: 'utensils', sortOrder: 18 },
  { slug: 'book-clubs', label: 'Books & Essays', category: 'Food & Lifestyle', iconName: 'book-open', sortOrder: 19 },
  { slug: 'city-walks', label: 'City Walks & Cafes', category: 'Food & Lifestyle', iconName: 'map-pin', sortOrder: 20 },
  { slug: 'hiking-trails', label: 'Hiking & Nature', category: 'Outdoors & Travel', iconName: 'mountain', sortOrder: 21 },
  { slug: 'solo-travel', label: 'Travel & Postcards', category: 'Outdoors & Travel', iconName: 'compass', sortOrder: 22 },
  { slug: 'cycling', label: 'Cycling', category: 'Outdoors & Travel', iconName: 'bike', sortOrder: 23 },
  { slug: 'creative-coding', label: 'Creative Tech', category: 'Tech & Maker', iconName: 'code', sortOrder: 24 },
] as const;

async function main() {
  await db
    .insert(interests)
    .values([...CURATED_INTERESTS])
    .onConflictDoNothing({ target: interests.slug });

  const all = await db.select({ slug: interests.slug }).from(interests);
  console.log(`Seeded DuetBooth curated interests catalog (${all.length} total rows).`);
  await pool.end();
}

main().catch(async (err) => {
  console.error('Failed to seed interests catalog:', err);
  await pool.end().catch(() => {});
  process.exit(1);
});

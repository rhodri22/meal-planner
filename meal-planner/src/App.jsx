import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Plus, Star, X, Minus, ChefHat, Calendar, ShoppingBasket, Package,
  Edit3, Trash2, Search, Check, ChevronLeft, ChevronRight, ChevronUp, ChevronDown,
  Trash, RotateCcw, Filter, RefreshCw, Shuffle, Play, Link, ClipboardList,
  UtensilsCrossed, Repeat2, Camera, Timer, GripVertical, Settings, Sparkles, Activity,
  Bookmark, Clock, Mic, Heart, Image as ImageIcon,
  Sun, BookOpen, ShoppingBag, SlidersHorizontal, Share2
} from 'lucide-react';
import './App.css';
import { supabase, HOUSEHOLD_ID } from './supabase.js';

// ============================================================
// CONSTANTS
// ============================================================
const STORAGE_KEY = 'meal-planner-v1';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_SHORT = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun' };
const DAY_LONG = { monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday' };

const AISLES = [
  { id: 'produce', label: 'Produce' },
  { id: 'meat', label: 'Meat' },
  { id: 'fish', label: 'Fish' },
  { id: 'dairy', label: 'Dairy & eggs' },
  { id: 'pantry', label: 'Pantry' },
  { id: 'spices', label: 'Spices' },
  { id: 'bakery', label: 'Bakery' },
  { id: 'frozen', label: 'Frozen' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'household', label: 'Household' },
  { id: 'pets', label: 'Pets' },
  { id: 'baby', label: 'Baby' },
  { id: 'other', label: 'Other' },
];

const THEMES = [
  { id: 'auto',  label: 'Auto',  swatchClass: 'mp-theme-swatch-auto' },
  { id: 'light', label: 'Light', swatchClass: 'mp-theme-swatch-light' },
  { id: 'dark',  label: 'Dark',  swatchClass: 'mp-theme-swatch-dark' },
];

const TAGS = ['quick', 'veggie', 'high-iron', 'high-protein', 'comfort', 'freezer-friendly', 'one-tray', 'weeknight', 'weekend', 'meal-prep'];

const COMMON_PANTRY = ['salt', 'black pepper', 'olive oil', 'butter', 'garlic', 'onion'];

const MEAL_TYPES = [
  { id: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { id: 'lunch',     label: 'Lunch',     emoji: '☀️'  },
  { id: 'dinner',    label: 'Dinner',    emoji: '🌙' },
  { id: 'snack',     label: 'Snack',     emoji: '🫐' },
];

const MEAL_SLOTS = MEAL_TYPES.map(m => m.id); // ['breakfast', 'lunch', 'dinner', 'snack']

const emptyDaySlots = () => Object.fromEntries(MEAL_SLOTS.map(s => [s, null]));

const CARD_COLORS = ['#B83F2A','#5F6B4E','#8B2635','#C8780A','#2E5E74','#6B4226','#1F5F5B','#7B3F6B'];

function getCardColor(id) {
  if (!id) return CARD_COLORS[0];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = id.charCodeAt(i) + ((h << 5) - h);
  return CARD_COLORS[Math.abs(h) % CARD_COLORS.length];
}

function getCuisineEmoji(cuisine) {
  const c = (cuisine || '').toLowerCase();
  if (c.includes('mexican')) return '🌮';
  if (c.includes('thai')) return '🍜';
  if (c.includes('indian')) return '🍛';
  if (c.includes('italian')) return '🍝';
  if (c.includes('chinese')) return '🥡';
  if (c.includes('vietnamese')) return '🍱';
  if (c.includes('korean')) return '🥘';
  if (c.includes('greek') || c.includes('mediterranean')) return '🫒';
  if (c.includes('middle eastern')) return '🧆';
  if (c.includes('modern')) return '🍽️';
  return '🍴';
}

// ============================================================
// SEED RECIPES
// ============================================================
const SEED_RECIPES = [
  {
    id: 'turkey-chili',
    name: 'Turkey Mince Chili',
    cuisine: 'Mexican',
    time: '50 min',
    servings: 2,
    tags: ['high-iron', 'high-protein', 'comfort', 'freezer-friendly', 'weeknight'],
    notes: 'Tastes even better the next day. Black beans and kidney beans are excellent iron and magnesium sources. For heat, add a chopped jalapeño with the peppers.',
    ingredients: [
      { name: 'turkey mince', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'large onion', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 4, unit: '', aisle: 'produce' },
      { name: 'red bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'green bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'tin chopped tomatoes', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'tin kidney beans', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'tin black beans', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'tomato paste', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'chicken stock', amount: 200, unit: 'ml', aisle: 'pantry' },
      { name: 'ground cumin', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'smoked paprika', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'chili powder', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'dried oregano', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'olive oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'salmon-quinoa',
    name: 'Baked Salmon with Quinoa & Garlicky Spinach',
    cuisine: 'Mediterranean',
    time: '30 min',
    servings: 2,
    tags: ['quick', 'high-protein', 'high-iron', 'weeknight'],
    notes: 'If still frozen, go straight from freezer to oven — add 5 extra minutes. Quinoa is a complete protein and a superb source of magnesium and iron. Adjust amounts to taste.',
    ingredients: [
      { name: 'salmon fillets', amount: 2, unit: '', aisle: 'fish' },
      { name: 'quinoa', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'baby spinach', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'garlic cloves', amount: 3, unit: '', aisle: 'produce' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'smoked paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'chili flakes', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'viet-roast-chicken',
    name: 'Vietnamese-Style Roast Chicken & Asian Veggies',
    cuisine: 'Vietnamese',
    time: '1h 30min',
    servings: 4,
    tags: ['weekend', 'comfort', 'high-protein', 'one-tray'],
    notes: "Stuff the cavity with bruised lemongrass and ginger. Carrots and bok choy go in for the last 20 minutes so they keep their bite. Reserve the pan juices — they're brilliant spooned over rice.",
    ingredients: [
      { name: 'whole chicken', amount: 1.5, unit: 'kg', aisle: 'meat' },
      { name: 'lemongrass stalks', amount: 2, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 30, unit: 'g', aisle: 'produce' },
      { name: 'garlic cloves', amount: 6, unit: '', aisle: 'produce' },
      { name: 'spring onions', amount: 4, unit: '', aisle: 'produce' },
      { name: 'bok choy', amount: 4, unit: '', aisle: 'produce' },
      { name: 'carrots', amount: 2, unit: '', aisle: 'produce' },
      { name: 'red chili', amount: 1, unit: '', aisle: 'produce' },
      { name: 'lime', amount: 1, unit: '', aisle: 'produce' },
      { name: 'fish sauce', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soy sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'five-spice powder', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'thai-red-prawn-curry',
    name: 'Thai Red Prawn Curry',
    cuisine: 'Thai',
    time: '30 min',
    servings: 2,
    tags: ['quick', 'high-protein', 'weeknight'],
    notes: "If your curry paste lacks heat, add a sliced red chili. The prawns go in at the very end — 3–4 minutes is plenty. Don't skip the lime at the finish.",
    ingredients: [
      { name: 'raw king prawns', amount: 300, unit: 'g', aisle: 'fish' },
      { name: 'red curry paste', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'coconut milk', amount: 400, unit: 'ml', aisle: 'pantry' },
      { name: 'jasmine rice', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'red bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'baby corn', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'garlic cloves', amount: 2, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 15, unit: 'g', aisle: 'produce' },
      { name: 'lime', amount: 1, unit: '', aisle: 'produce' },
      { name: 'Thai basil', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'fish sauce', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'brown sugar', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'chicken-couscous-salad',
    name: 'Grilled Chicken Salad with Pearl Couscous & Crispy Chickpeas',
    cuisine: 'Mediterranean',
    time: '35 min',
    servings: 2,
    tags: ['high-protein', 'meal-prep', 'weeknight', 'quick'],
    notes: 'Roast the chickpeas at 200°C for 25 min with oil and paprika until crackly. A bit of lemon zest in the dressing makes the whole thing sing.',
    ingredients: [
      { name: 'chicken breasts', amount: 2, unit: '', aisle: 'meat' },
      { name: 'pearl couscous', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'tin chickpeas', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'mixed salad leaves', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'cherry tomatoes', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'cucumber', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'red onion', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'feta', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
      { name: 'olive oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'smoked paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'dried oregano', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'lentil-tahini-bowl',
    name: 'Roasted Veggie & Lentil Bowl with Tahini Dressing',
    cuisine: 'Middle Eastern',
    time: '45 min',
    servings: 2,
    tags: ['veggie', 'high-iron', 'high-protein', 'meal-prep', 'comfort'],
    notes: "Loosen the tahini with warm water — it'll seize on you otherwise. Toast the pumpkin seeds dry in a pan for an extra layer of crunch.",
    ingredients: [
      { name: 'green or brown lentils', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'sweet potato', amount: 1, unit: '', aisle: 'produce' },
      { name: 'courgette', amount: 1, unit: '', aisle: 'produce' },
      { name: 'red bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'red onion', amount: 1, unit: '', aisle: 'produce' },
      { name: 'baby spinach', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'garlic cloves', amount: 2, unit: '', aisle: 'produce' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
      { name: 'tahini', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'olive oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'pumpkin seeds', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'smoked paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'sweet-potato-enchiladas',
    name: 'Black Bean & Sweet Potato Enchiladas',
    cuisine: 'Mexican',
    time: '50 min',
    servings: 2,
    tags: ['veggie', 'comfort', 'high-iron', 'freezer-friendly', 'weeknight'],
    notes: 'Roast the sweet potato cubes first — colder cubes hold their shape when wrapped. A dollop of sour cream on top is non-negotiable.',
    ingredients: [
      { name: 'sweet potato', amount: 2, unit: '', aisle: 'produce' },
      { name: 'tin black beans', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'corn tortillas', amount: 6, unit: '', aisle: 'bakery' },
      { name: 'tin chopped tomatoes', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'grated cheddar', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'onion', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 3, unit: '', aisle: 'produce' },
      { name: 'lime', amount: 1, unit: '', aisle: 'produce' },
      { name: 'fresh coriander', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'tomato paste', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'ground cumin', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'smoked paprika', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'chili powder', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'chicken-chickpea-curry',
    name: 'Chicken & Chickpea Coconut Curry with Spinach',
    cuisine: 'Indian',
    time: '40 min',
    servings: 2,
    tags: ['comfort', 'high-iron', 'high-protein', 'freezer-friendly', 'weeknight'],
    notes: 'Thighs over breasts here — they stay tender. Stir the spinach in at the very end so it wilts but stays green.',
    ingredients: [
      { name: 'boneless chicken thighs', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'tin chickpeas', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'coconut milk', amount: 400, unit: 'ml', aisle: 'pantry' },
      { name: 'baby spinach', amount: 150, unit: 'g', aisle: 'produce' },
      { name: 'onion', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 3, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 20, unit: 'g', aisle: 'produce' },
      { name: 'fresh coriander', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'tomato paste', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'basmati rice', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'ground coriander', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'turmeric', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'garam masala', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'cayenne pepper', amount: 0.25, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'orange-pork-tenderloin',
    name: 'Orange-Glazed Pork Tenderloin with Sweet Potato & Broccoli',
    cuisine: 'Modern',
    time: '40 min',
    servings: 2,
    tags: ['high-protein', 'one-tray', 'weekend'],
    notes: 'Sear the tenderloin first for colour, then finish in the oven with the glaze brushed on. Internal temp 63°C, then rest 8 minutes before slicing.',
    ingredients: [
      { name: 'pork tenderloin', amount: 500, unit: 'g', aisle: 'meat' },
      { name: 'sweet potato', amount: 2, unit: '', aisle: 'produce' },
      { name: 'tenderstem broccoli', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'orange', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 3, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 15, unit: 'g', aisle: 'produce' },
      { name: 'honey', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soy sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'Dijon mustard', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'air-fryer-tandoori',
    name: 'Air Fryer Tandoori Chicken with Raita & Kachumber',
    cuisine: 'Indian',
    time: '35 min (+ marinade)',
    servings: 2,
    tags: ['quick', 'high-protein', 'weeknight'],
    notes: 'Marinate at least 30 minutes, ideally overnight. Air fryer at 200°C for 12–15 minutes. Use half the yogurt for the marinade, half for the raita.',
    ingredients: [
      { name: 'boneless chicken thighs', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'Greek yogurt', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'cucumber', amount: 1, unit: '', aisle: 'produce' },
      { name: 'tomatoes', amount: 2, unit: '', aisle: 'produce' },
      { name: 'red onion', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'fresh mint', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'fresh coriander', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'garlic cloves', amount: 3, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 20, unit: 'g', aisle: 'produce' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
      { name: 'green chili', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garam masala', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'turmeric', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'smoked paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground coriander', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'pork-chops-apple',
    name: 'Pork Chops with Apple, Honey-Mustard Glaze & Sweet Potato',
    cuisine: 'Modern',
    time: '40 min',
    servings: 2,
    tags: ['comfort', 'weeknight', 'high-protein'],
    notes: "Pat the chops dry — wet pork won't sear. Add the apple wedges to the pan in the last 4 minutes so they soften but hold their shape.",
    ingredients: [
      { name: 'pork chops', amount: 2, unit: '', aisle: 'meat' },
      { name: 'apple', amount: 1, unit: '', aisle: 'produce' },
      { name: 'sweet potato', amount: 2, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 2, unit: '', aisle: 'produce' },
      { name: 'fresh thyme', amount: 1, unit: 'tsp', aisle: 'produce' },
      { name: 'Dijon mustard', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'wholegrain mustard', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'butter', amount: 20, unit: 'g', aisle: 'dairy' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'marry-me-chicken',
    name: 'Marry Me Chicken & Cannellini Beans',
    cuisine: 'Italian',
    time: '35 min',
    servings: 2,
    tags: ['comfort', 'weeknight', 'high-protein', 'freezer-friendly'],
    notes: 'Use the oil from the sun-dried tomato jar for searing — extra flavour for free. Cannellini beans bring a creamy backbone without needing more cream.',
    ingredients: [
      { name: 'chicken breasts', amount: 2, unit: '', aisle: 'meat' },
      { name: 'tin cannellini beans', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'sun-dried tomatoes', amount: 80, unit: 'g', aisle: 'pantry' },
      { name: 'baby spinach', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'garlic cloves', amount: 4, unit: '', aisle: 'produce' },
      { name: 'fresh basil', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'double cream', amount: 200, unit: 'ml', aisle: 'dairy' },
      { name: 'parmesan', amount: 50, unit: 'g', aisle: 'dairy' },
      { name: 'butter', amount: 20, unit: 'g', aisle: 'dairy' },
      { name: 'chicken stock', amount: 150, unit: 'ml', aisle: 'pantry' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'dried oregano', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'chili flakes', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'sesame-turkey-noodles',
    name: 'Sesame Ginger Turkey Mince Noodles',
    cuisine: 'Chinese-inspired',
    time: '25 min',
    servings: 2,
    tags: ['quick', 'high-protein', 'meal-prep', 'weeknight'],
    notes: "Brown the mince until crispy in places — that texture is the whole dish. Toss the noodles in off the heat so they don't turn to mush. Keeps well for 3 days.",
    ingredients: [
      { name: 'turkey mince', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'medium egg noodles', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'bok choy', amount: 2, unit: '', aisle: 'produce' },
      { name: 'spring onions', amount: 4, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 3, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 25, unit: 'g', aisle: 'produce' },
      { name: 'red chili', amount: 1, unit: '', aisle: 'produce' },
      { name: 'soy sauce', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'oyster sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'rice wine vinegar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'sesame seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'crispy-tofu-peanut-noodles',
    name: 'Crispy Tofu & Broccoli with Peanut Noodles',
    cuisine: 'Asian-fusion',
    time: '35 min',
    servings: 2,
    tags: ['veggie', 'high-protein', 'meal-prep', 'weeknight'],
    notes: "Press the tofu for at least 20 minutes — the drier it is, the crispier it gets. Coat in cornstarch before frying. The peanut sauce thickens as it sits; loosen with a splash of warm water.",
    ingredients: [
      { name: 'firm tofu', amount: 400, unit: 'g', aisle: 'other' },
      { name: 'rice noodles', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'tenderstem broccoli', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'spring onions', amount: 3, unit: '', aisle: 'produce' },
      { name: 'red chili', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 2, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 15, unit: 'g', aisle: 'produce' },
      { name: 'lime', amount: 1, unit: '', aisle: 'produce' },
      { name: 'peanut butter', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soy sauce', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'rice wine vinegar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'cornstarch', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'pork-bulgogi-bowl',
    name: 'Korean-Style Pork Bulgogi Bowl',
    cuisine: 'Korean',
    time: '30 min',
    servings: 2,
    tags: ['high-protein', 'meal-prep', 'weeknight', 'quick'],
    notes: "Gochujang is in most Asian supermarkets. If you can't find it, sriracha and miso (2:1) is a reasonable swap. Prep a double batch of the pork — it reheats brilliantly.",
    ingredients: [
      { name: 'pork mince', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'jasmine rice', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'cucumber', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'spring onions', amount: 3, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 3, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 20, unit: 'g', aisle: 'produce' },
      { name: 'gochujang', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soy sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'rice wine vinegar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'brown sugar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'hoisin-chicken-noodles',
    name: 'Hoisin Chicken Noodle Stir-Fry',
    cuisine: 'Chinese-inspired',
    time: '25 min',
    servings: 2,
    tags: ['quick', 'high-protein', 'meal-prep', 'weeknight'],
    notes: "Slice the chicken thin so it cooks in under 3 minutes. High heat, quick toss — the whole wok stage is 10 minutes once everything is prepped. Fresh udon work best; dried are fine.",
    ingredients: [
      { name: 'boneless chicken thighs', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'udon noodles', amount: 300, unit: 'g', aisle: 'pantry' },
      { name: 'pak choi', amount: 2, unit: '', aisle: 'produce' },
      { name: 'carrot', amount: 1, unit: '', aisle: 'produce' },
      { name: 'sugar snap peas', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'spring onions', amount: 3, unit: '', aisle: 'produce' },
      { name: 'garlic cloves', amount: 3, unit: '', aisle: 'produce' },
      { name: 'fresh ginger', amount: 20, unit: 'g', aisle: 'produce' },
      { name: 'hoisin sauce', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soy sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'oyster sauce', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'greek-chicken-orzo',
    name: 'Greek Chicken & Orzo Salad',
    cuisine: 'Greek',
    time: '30 min',
    servings: 2,
    tags: ['high-protein', 'meal-prep', 'weeknight', 'quick'],
    notes: 'Dress the orzo while still warm — it absorbs flavour much better than cold. Holds well in the fridge for 2 days; add an extra squeeze of lemon before serving.',
    ingredients: [
      { name: 'chicken breasts', amount: 2, unit: '', aisle: 'meat' },
      { name: 'orzo', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'cherry tomatoes', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'cucumber', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'kalamata olives', amount: 80, unit: 'g', aisle: 'pantry' },
      { name: 'red onion', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'feta', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'fresh parsley', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'fresh mint', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
      { name: 'olive oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'dried oregano', amount: 1.5, unit: 'tsp', aisle: 'spices' },
      { name: 'garlic powder', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'aubergine-halloumi-salad',
    name: 'Roasted Aubergine & Halloumi Salad with Pomegranate',
    cuisine: 'Mediterranean',
    time: '40 min',
    servings: 2,
    tags: ['veggie', 'comfort', 'weekend', 'meal-prep'],
    notes: "Salt the aubergine and leave 10 minutes before roasting — removes bitterness and helps it crisp. Toast the pine nuts in a dry pan, 2 minutes max. Grill the halloumi last so it's warm when you plate up.",
    ingredients: [
      { name: 'large aubergine', amount: 1, unit: '', aisle: 'produce' },
      { name: 'halloumi', amount: 250, unit: 'g', aisle: 'dairy' },
      { name: 'rocket', amount: 80, unit: 'g', aisle: 'produce' },
      { name: 'pomegranate seeds', amount: 80, unit: 'g', aisle: 'produce' },
      { name: 'cucumber', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'red onion', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'fresh mint', amount: 1, unit: 'handful', aisle: 'produce' },
      { name: 'pine nuts', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
      { name: 'tahini', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'olive oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'ground cumin', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'smoked paprika', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // New recipes added by request
  // ────────────────────────────────────────────────────────────
  {
    id: 'cacio-e-pere',
    name: 'Cacio e Pere',
    cuisine: 'Italian',
    time: '20 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['quick', 'veggie', 'comfort'],
    makesLeftovers: false,
    notes: 'Roman pasta with pears, pecorino and lots of black pepper. The pear melts into the cheese sauce — surprising and delicious.',
    steps: [
      'Bring a large pot of salted water to a boil.',
      'Peel one of the pears, cut into small dice. Finely grate the second pear (skin on).',
      'Toast cracked black pepper in a wide dry pan for 30 seconds until fragrant.',
      'Cook the pasta until 2 minutes shy of al dente. Reserve 1 cup of pasta water.',
      'Add the diced pear and a ladle of pasta water to the pan with pepper. Simmer 1 minute.',
      'Drain pasta, add to pan with a knob of butter. Toss off the heat.',
      'Add the grated pear and pecorino in handfuls, tossing rapidly with a splash of pasta water to make a creamy sauce. Finish with parmesan and more pepper.',
    ],
    ingredients: [
      { name: 'tonnarelli or spaghetti', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'pecorino romano', amount: 80, unit: 'g', aisle: 'dairy' },
      { name: 'parmigiano reggiano', amount: 20, unit: 'g', aisle: 'dairy' },
      { name: 'ripe williams pears', amount: 2, unit: '', aisle: 'produce' },
      { name: 'butter', amount: 20, unit: 'g', aisle: 'dairy' },
      { name: 'black pepper, freshly cracked', amount: 2, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'slow-chicken-peas-carrots-gravy',
    name: 'Slow-cooked Chicken with Peas, Carrots and Gravy',
    cuisine: 'Comfort',
    time: '1 hr 5 min',
    servings: 4,
    mealType: 'dinner',
    tags: ['comfort', 'meal-prep', 'freezer-friendly', 'weekend'],
    makesLeftovers: true,
    notes: 'Recipe from Simple Home Edit (Nicole Maguire). Tender chicken in a rich gravy. Serve over mashed potato.',
    steps: [
      'Combine the chicken with paprika, oregano, thyme, onion powder, salt, pepper, sugar and olive oil. Toss to coat.',
      'Heat a large heavy pan over medium-high. Brown the chicken 4–5 minutes per side until golden. Remove and set aside.',
      'Reduce heat to medium. Add onion, cook 5–6 minutes, then add carrots and cook 3–4 minutes more.',
      'Add butter and garlic, cook 1 minute until fragrant. Sprinkle in flour, stir 1–2 minutes. Add tomato paste, cook 1 minute.',
      'Pour in half the stock, stir smooth, then add remaining stock and water. Add thyme, Worcestershire and dark soy.',
      'Return chicken to pan. Simmer partially covered on low for 35–40 minutes.',
      'Uncover, simmer 10–15 minutes more until gravy is glossy and thick.',
      'Stir in peas, cook 5 minutes until vibrant. Season to taste. Serve over mashed potato.',
    ],
    ingredients: [
      { name: 'boneless skinless chicken thighs', amount: 800, unit: 'g', aisle: 'meat' },
      { name: 'sweet paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'dried oregano', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'dried thyme', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'onion powder', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'white sugar', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'brown onion, finely diced', amount: 1, unit: '', aisle: 'produce' },
      { name: 'carrots, thickly sliced', amount: 4, unit: '', aisle: 'produce' },
      { name: 'unsalted butter', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'garlic, minced', amount: 1, unit: 'tsp', aisle: 'produce' },
      { name: 'plain flour', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'tomato paste', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'beef stock', amount: 500, unit: 'ml', aisle: 'pantry' },
      { name: 'water', amount: 60, unit: 'ml', aisle: 'pantry' },
      { name: 'fresh thyme sprigs', amount: 4, unit: '', aisle: 'produce' },
      { name: 'worcestershire sauce', amount: 2, unit: 'tsp', aisle: 'pantry' },
      { name: 'dark soy sauce', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'frozen peas', amount: 155, unit: 'g', aisle: 'frozen' },
    ],
  },
  {
    id: 'bean-carbonara',
    name: 'Bean Carbonara',
    cuisine: 'Italian-inspired',
    time: '25 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['quick', 'high-protein', 'high-iron', 'weeknight', 'comfort'],
    makesLeftovers: false,
    notes: 'Bold Bean Co\'s riff on carbonara — butter beans for extra protein and fibre alongside the pancetta. Surprisingly close to the original.',
    steps: [
      'Bring a large pot of salted water to a boil. Cook the spaghetti.',
      'While the pasta cooks, fry pancetta in a wide pan over medium heat until crisp and golden, 5 minutes.',
      'Drain the butter beans, add to the pan with the pancetta. Mash about half lightly with a fork. Cook 2 minutes.',
      'In a bowl, whisk egg yolks, whole egg, pecorino, parmesan and lots of black pepper.',
      'Reserve a cup of pasta water. Drain pasta and add to pan off the heat with a splash of pasta water.',
      'Toss in the egg mix, tossing vigorously — add more pasta water to loosen to a glossy creamy sauce. Never put back on heat or the eggs scramble.',
      'Serve immediately with extra cheese and pepper.',
    ],
    ingredients: [
      { name: 'spaghetti', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'pancetta or smoked bacon, diced', amount: 100, unit: 'g', aisle: 'meat' },
      { name: 'butter beans (jar or tin)', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'egg yolks', amount: 3, unit: '', aisle: 'dairy' },
      { name: 'whole egg', amount: 1, unit: '', aisle: 'dairy' },
      { name: 'pecorino romano, finely grated', amount: 60, unit: 'g', aisle: 'dairy' },
      { name: 'parmesan, finely grated', amount: 20, unit: 'g', aisle: 'dairy' },
      { name: 'black pepper, lots, freshly cracked', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'savoury-crepes-ham-gruyere',
    name: 'Savoury Crepes with Ham, Gruyere & Eggs',
    cuisine: 'French',
    time: '40 min',
    servings: 2,
    mealType: 'breakfast',
    tags: ['comfort', 'weekend'],
    makesLeftovers: false,
    notes: 'Brunch showstopper. Make the crepe batter ahead and rest in the fridge.',
    steps: [
      'Whisk flour, eggs, milk and a pinch of salt to a smooth batter. Stir in melted butter and chives. Rest 20 minutes.',
      'Make a quick hollandaise: melt butter. Whisk egg yolks with lemon and a splash of warm water over a bain marie until pale. Slowly drizzle in melted butter, whisking constantly. Season.',
      'Heat a non-stick pan over medium heat, lightly buttered. Pour in a thin layer of batter, swirl. Cook 1 minute per side. Repeat for 4 crepes total.',
      'Spread each crepe with dijon, layer with gruyere and ham. Fold into quarters and warm gently in the pan to melt the cheese.',
      'Fry the eggs in butter, sunny-side up.',
      'Plate two folded crepes per person, top with a fried egg, spoon hollandaise over and finish with extra chives.',
    ],
    ingredients: [
      { name: 'plain flour', amount: 120, unit: 'g', aisle: 'pantry' },
      { name: 'milk', amount: 250, unit: 'ml', aisle: 'dairy' },
      { name: 'eggs', amount: 6, unit: '', aisle: 'dairy' },
      { name: 'melted butter', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'chives, finely chopped', amount: 3, unit: 'tbsp', aisle: 'produce' },
      { name: 'dijon mustard', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'smoked ham slices', amount: 120, unit: 'g', aisle: 'meat' },
      { name: 'gruyere, grated', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'butter for cooking', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'butter for hollandaise', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'lemon, juiced', amount: 0.5, unit: '', aisle: 'produce' },
    ],
  },
  {
    id: 'korean-fried-chicken-tenders',
    name: 'Korean Fried Chicken Tenders',
    cuisine: 'Korean',
    time: '40 min',
    servings: 3,
    mealType: 'dinner',
    tags: ['high-protein', 'weekend', 'comfort'],
    makesLeftovers: false,
    notes: 'Double-fried for that signature shatter-crisp coating. The gochujang glaze is the star.',
    steps: [
      'Cut chicken into strips. Toss with salt and a splash of milk to tenderise (15 min).',
      'Whisk cornstarch and flour. Coat each tender thoroughly, shaking off excess.',
      'Heat oil to 160°C. Fry chicken in batches for 6 minutes — pale and just cooked. Drain.',
      'For the glaze: in a small pan, simmer gochujang, soy, honey, rice vinegar, garlic and ginger for 2 minutes until glossy. Stir in sesame oil.',
      'Heat oil to 190°C. Fry the chicken a second time for 2–3 minutes until deep golden and crisp. Drain briefly.',
      'Toss hot chicken in the warm glaze. Plate, sprinkle generously with sesame seeds and scallions.',
    ],
    ingredients: [
      { name: 'chicken tenders or breast', amount: 600, unit: 'g', aisle: 'meat' },
      { name: 'milk', amount: 100, unit: 'ml', aisle: 'dairy' },
      { name: 'cornstarch', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'plain flour', amount: 50, unit: 'g', aisle: 'pantry' },
      { name: 'neutral oil for frying', amount: 1, unit: 'l', aisle: 'pantry' },
      { name: 'gochujang', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soy sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'rice vinegar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'garlic, minced', amount: 3, unit: '', aisle: 'produce' },
      { name: 'fresh ginger, grated', amount: 1, unit: 'tbsp', aisle: 'produce' },
      { name: 'sesame oil', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'sesame seeds', amount: 1, unit: 'tbsp', aisle: 'spices' },
      { name: 'scallions, sliced', amount: 3, unit: '', aisle: 'produce' },
    ],
  },
  {
    id: 'lagomchef-quinoa-bowl',
    name: 'Lagomchef\'s Quinoa, Asparagus & Pea Bowl',
    cuisine: 'Modern',
    time: '25 min',
    servings: 2,
    mealType: 'lunch',
    tags: ['quick', 'veggie', 'high-protein', 'meal-prep', 'high-iron'],
    makesLeftovers: true,
    notes: 'Bright, punchy and very meal-preppable. Add chicken thighs and crushed peanuts for protein.',
    steps: [
      'Cook the quinoa in salted water for 12 minutes until tender. Drain.',
      'Bring a pot of salted water to a boil. Blanch asparagus and green beans for 2 minutes, then drop in peas for 30 seconds. Drain and shock in cold water.',
      'Whisk the dressing: soy, olive oil, vinegar, honey, sriracha, ginger and garlic.',
      'If using chicken: season thighs, pan fry for 6 minutes per side until golden and cooked through. Slice.',
      'Toss quinoa and veg with most of the dressing. Top with chicken (if using), tear mint over, scatter peanuts, drizzle remaining dressing.',
    ],
    ingredients: [
      { name: 'quinoa', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'asparagus, trimmed', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'green beans, trimmed', amount: 150, unit: 'g', aisle: 'produce' },
      { name: 'peas', amount: 100, unit: 'g', aisle: 'frozen' },
      { name: 'soy sauce', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'olive oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'rice vinegar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sriracha', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'fresh ginger, grated', amount: 1, unit: 'tbsp', aisle: 'produce' },
      { name: 'garlic, minced', amount: 2, unit: '', aisle: 'produce' },
      { name: 'mint leaves', amount: 0.5, unit: 'cup', aisle: 'produce' },
      { name: 'chicken thighs (optional)', amount: 300, unit: 'g', aisle: 'meat' },
      { name: 'roasted peanuts, crushed (optional)', amount: 40, unit: 'g', aisle: 'pantry' },
    ],
  },
  {
    id: 'asparagus-wild-garlic-couscous',
    name: 'Asparagus & Wild Garlic Couscous',
    cuisine: 'Mediterranean',
    time: '20 min',
    servings: 2,
    mealType: 'lunch',
    tags: ['quick', 'veggie', 'weeknight'],
    makesLeftovers: false,
    notes: 'Inspired by Tish Wonders. If you can\'t find wild garlic, use baby spinach plus an extra garlic clove.',
    steps: [
      'Bring stock to a boil, pour over the couscous in a bowl. Cover and rest for 5 minutes.',
      'Roast or pan-fry asparagus in olive oil until charred, 5 minutes.',
      'Blitz wild garlic with olive oil, parmesan, pine nuts, lemon juice and salt to a rough pesto.',
      'Fluff the couscous with a fork. Fold through most of the pesto.',
      'Top with the asparagus, dollops of remaining pesto, and a squeeze of lemon. Shave extra parmesan over.',
    ],
    ingredients: [
      { name: 'couscous', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'vegetable stock', amount: 200, unit: 'ml', aisle: 'pantry' },
      { name: 'asparagus, trimmed', amount: 250, unit: 'g', aisle: 'produce' },
      { name: 'olive oil', amount: 4, unit: 'tbsp', aisle: 'pantry' },
      { name: 'wild garlic leaves (or baby spinach)', amount: 60, unit: 'g', aisle: 'produce' },
      { name: 'parmesan, grated', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'pine nuts, toasted', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
    ],
  },
  {
    id: 'pan-seared-steak-classic-side',
    name: 'Pan-Seared Steak with Buttery Greens',
    cuisine: 'Modern',
    time: '20 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['quick', 'high-protein', 'high-iron', 'weekend'],
    makesLeftovers: false,
    notes: 'Simple, no fuss. The two keys: dry the steak hard before searing, and rest properly.',
    steps: [
      'Take steaks out of the fridge 30 minutes before cooking. Pat very dry with paper towels and season generously with salt.',
      'Heat a heavy pan (cast iron is best) until smoking hot.',
      'Add neutral oil. Sear steaks for 2–3 minutes per side undisturbed.',
      'Add butter, garlic and thyme. Tilt the pan and spoon the foaming butter over the steaks for 1 minute.',
      'Rest steaks on a board for 5 minutes — non-negotiable.',
      'Meanwhile, blanch the greens for 2 minutes. Drain, toss in the steak pan with butter, lemon and salt.',
      'Slice steak against the grain. Plate with greens and spoon over any resting juices.',
    ],
    ingredients: [
      { name: 'ribeye or sirloin steaks (2cm thick)', amount: 2, unit: '', aisle: 'meat' },
      { name: 'neutral oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'butter', amount: 40, unit: 'g', aisle: 'dairy' },
      { name: 'garlic cloves, smashed', amount: 3, unit: '', aisle: 'produce' },
      { name: 'fresh thyme sprigs', amount: 4, unit: '', aisle: 'produce' },
      { name: 'tenderstem broccoli or green beans', amount: 300, unit: 'g', aisle: 'produce' },
      { name: 'lemon', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'flaky salt', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'silken-tofu-ginger-soy',
    name: 'Cold Silken Tofu with Soy & Ginger',
    cuisine: 'Chinese-inspired',
    time: '10 min',
    servings: 2,
    mealType: 'lunch',
    tags: ['quick', 'veggie', 'high-protein'],
    makesLeftovers: false,
    notes: 'Five minutes of work. Cooling, savoury, and the texture is glorious. Eat with rice or as a starter.',
    steps: [
      'Carefully turn the silken tofu out onto a serving plate. Pat the top dry with paper towel.',
      'Whisk soy sauce, black vinegar, sesame oil, sugar and a tablespoon of water.',
      'Pour the dressing around (not over) the tofu.',
      'Top with grated ginger, finely sliced scallions and a generous drizzle of chili crisp.',
      'Scatter with sesame seeds. Spoon into bowls at the table.',
    ],
    ingredients: [
      { name: 'silken tofu', amount: 350, unit: 'g', aisle: 'dairy' },
      { name: 'soy sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'chinese black vinegar (or rice vinegar)', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'sugar', amount: 0.5, unit: 'tsp', aisle: 'pantry' },
      { name: 'fresh ginger, finely grated', amount: 1, unit: 'tbsp', aisle: 'produce' },
      { name: 'scallions, finely sliced', amount: 2, unit: '', aisle: 'produce' },
      { name: 'chili crisp (Lao Gan Ma or similar)', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame seeds', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'smoothie-choc-pb-banana',
    name: 'Chocolate Peanut Butter Banana Smoothie',
    cuisine: 'Smoothie',
    time: '5 min',
    servings: 1,
    mealType: 'breakfast',
    tags: ['quick', 'high-protein'],
    makesLeftovers: false,
    notes: '~35g protein. Tastes like a milkshake but somehow good for you.',
    steps: [
      'Add all ingredients to a blender.',
      'Blend until smooth and creamy. Pour and drink.',
    ],
    ingredients: [
      { name: 'frozen banana', amount: 1, unit: '', aisle: 'frozen' },
      { name: 'natural peanut butter', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'unsweetened cocoa powder', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'chocolate whey or plant protein', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'unsweetened almond milk', amount: 300, unit: 'ml', aisle: 'dairy' },
      { name: 'rolled oats', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'ice cubes', amount: 4, unit: '', aisle: 'frozen' },
    ],
  },
  {
    id: 'smoothie-berry-greek',
    name: 'Berry Greek Yogurt Smoothie',
    cuisine: 'Smoothie',
    time: '5 min',
    servings: 1,
    mealType: 'breakfast',
    tags: ['quick', 'high-protein'],
    makesLeftovers: false,
    notes: '~30g protein. Thick, creamy, properly filling.',
    steps: [
      'Add all ingredients to a blender. Blend until smooth.',
    ],
    ingredients: [
      { name: 'frozen mixed berries', amount: 150, unit: 'g', aisle: 'frozen' },
      { name: 'greek yogurt 0% or 2%', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'vanilla protein powder', amount: 25, unit: 'g', aisle: 'pantry' },
      { name: 'milk', amount: 200, unit: 'ml', aisle: 'dairy' },
      { name: 'honey', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'chia seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'smoothie-green-pineapple',
    name: 'Green Spinach Pineapple Smoothie',
    cuisine: 'Smoothie',
    time: '5 min',
    servings: 1,
    mealType: 'breakfast',
    tags: ['quick', 'veggie', 'high-protein', 'high-iron'],
    makesLeftovers: false,
    notes: '~28g protein with a clean tropical flavour. The pineapple completely overpowers the spinach.',
    steps: [
      'Add all ingredients to a blender. Blend until very smooth.',
    ],
    ingredients: [
      { name: 'baby spinach', amount: 50, unit: 'g', aisle: 'produce' },
      { name: 'frozen pineapple chunks', amount: 150, unit: 'g', aisle: 'frozen' },
      { name: 'frozen banana', amount: 0.5, unit: '', aisle: 'frozen' },
      { name: 'vanilla protein powder', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'coconut water', amount: 250, unit: 'ml', aisle: 'pantry' },
      { name: 'fresh ginger', amount: 1, unit: 'tsp', aisle: 'produce' },
      { name: 'lime juice', amount: 1, unit: 'tsp', aisle: 'produce' },
    ],
  },
  {
    id: 'smoothie-vanilla-almond-oat',
    name: 'Vanilla Almond Oat Smoothie',
    cuisine: 'Smoothie',
    time: '5 min',
    servings: 1,
    mealType: 'breakfast',
    tags: ['quick', 'high-protein', 'high-iron'],
    makesLeftovers: false,
    notes: '~32g protein. Pre-workout fuel that tastes like a vanilla shake.',
    steps: [
      'Add all ingredients to a blender. Blend until creamy.',
    ],
    ingredients: [
      { name: 'almond butter', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'rolled oats', amount: 40, unit: 'g', aisle: 'pantry' },
      { name: 'vanilla protein powder', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'frozen banana', amount: 1, unit: '', aisle: 'frozen' },
      { name: 'unsweetened almond milk', amount: 300, unit: 'ml', aisle: 'dairy' },
      { name: 'cinnamon', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'maple syrup', amount: 1, unit: 'tsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'smoothie-strawberry-tropical',
    name: 'Strawberry Tropical Protein Smoothie',
    cuisine: 'Smoothie',
    time: '5 min',
    servings: 1,
    mealType: 'breakfast',
    tags: ['quick', 'high-protein'],
    makesLeftovers: false,
    notes: '~30g protein. Bright, summery, sunshine in a glass.',
    steps: [
      'Add all ingredients to a blender. Blend until smooth.',
    ],
    ingredients: [
      { name: 'frozen strawberries', amount: 150, unit: 'g', aisle: 'frozen' },
      { name: 'frozen mango chunks', amount: 80, unit: 'g', aisle: 'frozen' },
      { name: 'greek yogurt 0%', amount: 150, unit: 'g', aisle: 'dairy' },
      { name: 'vanilla protein powder', amount: 25, unit: 'g', aisle: 'pantry' },
      { name: 'orange juice', amount: 150, unit: 'ml', aisle: 'pantry' },
      { name: 'flax seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'spaghetti-carbonara-italian',
    name: 'Spaghetti Carbonara (Italian)',
    cuisine: 'Italian',
    time: '20 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['quick', 'comfort', 'weeknight'],
    makesLeftovers: false,
    notes: 'No cream, no garlic, no peas. Just eggs, cheese, guanciale and pepper — like in Rome.',
    steps: [
      'Bring a large pot of salted water to a boil.',
      'Cut guanciale into thin lardons. Fry in a dry cold pan over medium heat — the fat will render. Cook 6 minutes until crisp and golden. Turn off heat.',
      'Whisk egg yolks, whole egg, pecorino and lots of fresh black pepper in a bowl.',
      'Cook spaghetti until al dente. Reserve a cup of pasta water.',
      'Drain pasta and add immediately to the pan with the guanciale (off the heat). Toss to coat in the fat.',
      'Add a splash of pasta water to the egg mix to temper it, then pour over the pasta. Toss vigorously, adding more pasta water as needed, until the sauce is glossy and creamy. The residual heat cooks the eggs.',
      'Serve immediately with extra pecorino and pepper.',
    ],
    ingredients: [
      { name: 'spaghetti or tonnarelli', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'guanciale (or pancetta)', amount: 120, unit: 'g', aisle: 'meat' },
      { name: 'egg yolks', amount: 4, unit: '', aisle: 'dairy' },
      { name: 'whole egg', amount: 1, unit: '', aisle: 'dairy' },
      { name: 'pecorino romano, finely grated', amount: 70, unit: 'g', aisle: 'dairy' },
      { name: 'black pepper, freshly cracked', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'thai-spicy-turkey-noodles',
    name: 'Thai Spicy Turkey Noodles with Holy Basil',
    cuisine: 'Thai',
    time: '20 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['quick', 'high-protein', 'weeknight'],
    makesLeftovers: true,
    notes: 'Pad Krapow-inspired noodles. Properly spicy. Top with a crispy fried egg if you want the full hit.',
    steps: [
      'Soak the rice noodles in just-boiled water for 5 minutes until pliable. Drain.',
      'Pound garlic and bird\'s eye chilies in a mortar (or finely chop).',
      'Heat a wok or large pan with oil until smoking. Add the garlic-chili paste, fry 30 seconds.',
      'Add turkey mince and break up, frying hard for 3 minutes until starting to crisp at the edges.',
      'Add soy sauces, fish sauce, oyster sauce and sugar. Toss for 1 minute.',
      'Add noodles and a splash of water. Toss to coat for 1 minute.',
      'Off the heat, fold through huge handfuls of thai basil and sliced shallot. Serve with lime.',
    ],
    ingredients: [
      { name: 'flat rice noodles', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'turkey mince', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'garlic cloves', amount: 5, unit: '', aisle: 'produce' },
      { name: 'bird\'s eye chilies', amount: 3, unit: '', aisle: 'produce' },
      { name: 'neutral oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'light soy sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'dark soy sauce', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'fish sauce', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'oyster sauce', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sugar', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'thai basil leaves', amount: 1, unit: 'cup', aisle: 'produce' },
      { name: 'shallot, sliced', amount: 1, unit: '', aisle: 'produce' },
      { name: 'lime wedges', amount: 2, unit: '', aisle: 'produce' },
    ],
  },
  {
    id: 'duck-blueberry-confit-potatoes',
    name: 'Duck Breast with Blueberry Sauce & Confit Potatoes',
    cuisine: 'French',
    time: '1 hr',
    servings: 2,
    mealType: 'dinner',
    tags: ['weekend', 'high-protein', 'high-iron'],
    makesLeftovers: false,
    notes: 'Special occasion territory. Score the duck fat properly — that\'s what gives you the crisp skin.',
    steps: [
      'Heat the oven to 160°C. Halve baby potatoes. Submerge in duck fat (or olive oil) with garlic and thyme. Bake uncovered for 50 minutes until tender and golden.',
      'Score the duck breast skin in a cross-hatch, cutting through the fat but not the meat. Season heavily with salt.',
      'Place duck breasts skin-side down in a cold pan. Turn heat to medium. Render for 8–10 minutes until the skin is deep golden and crisp.',
      'Pour off most of the fat (save it). Flip duck breasts and cook 3–4 minutes for medium-rare. Rest on a board for 5 minutes.',
      'In the same pan, add blueberries, port (or red wine), sugar and a splash of water. Reduce for 4 minutes until syrupy. Whisk in cold butter off the heat. Season.',
      'Slice duck against the grain. Plate with confit potatoes. Spoon blueberry sauce around.',
    ],
    ingredients: [
      { name: 'duck breasts', amount: 2, unit: '', aisle: 'meat' },
      { name: 'baby potatoes', amount: 500, unit: 'g', aisle: 'produce' },
      { name: 'duck fat (or olive oil)', amount: 200, unit: 'ml', aisle: 'pantry' },
      { name: 'garlic cloves, smashed', amount: 4, unit: '', aisle: 'produce' },
      { name: 'fresh thyme sprigs', amount: 6, unit: '', aisle: 'produce' },
      { name: 'fresh or frozen blueberries', amount: 150, unit: 'g', aisle: 'produce' },
      { name: 'port (or red wine)', amount: 80, unit: 'ml', aisle: 'pantry' },
      { name: 'sugar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'cold butter', amount: 30, unit: 'g', aisle: 'dairy' },
    ],
  },
  {
    id: 'lentil-chickpea-curry',
    name: 'Quick Lentil & Chickpea Curry',
    cuisine: 'Indian',
    time: '30 min',
    servings: 4,
    mealType: 'dinner',
    tags: ['veggie', 'high-protein', 'high-iron', 'freezer-friendly', 'meal-prep', 'weeknight'],
    makesLeftovers: true,
    notes: 'Honestly easy. Big batch, freezes brilliantly. Brilliant for next-day lunches with rice.',
    steps: [
      'Heat oil in a large pot. Add onion, cook 5 minutes. Add garlic and ginger, cook 1 minute.',
      'Add curry powder, cumin, turmeric and tomato paste. Cook 2 minutes until fragrant.',
      'Add tinned tomatoes, coconut milk, stock, lentils and chickpeas. Bring to a simmer.',
      'Cook 20 minutes, stirring occasionally, until lentils are tender and sauce thickens.',
      'Stir in baby spinach until wilted. Squeeze in lime, season with salt.',
      'Serve over rice with a dollop of yogurt and fresh coriander.',
    ],
    ingredients: [
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'large onion, diced', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic cloves, minced', amount: 4, unit: '', aisle: 'produce' },
      { name: 'fresh ginger, grated', amount: 1, unit: 'tbsp', aisle: 'produce' },
      { name: 'curry powder', amount: 2, unit: 'tbsp', aisle: 'spices' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground turmeric', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'tomato paste', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'tinned chopped tomatoes', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'coconut milk', amount: 400, unit: 'ml', aisle: 'pantry' },
      { name: 'vegetable stock', amount: 300, unit: 'ml', aisle: 'pantry' },
      { name: 'red lentils, rinsed', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'chickpeas, drained', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'baby spinach', amount: 150, unit: 'g', aisle: 'produce' },
      { name: 'lime', amount: 1, unit: '', aisle: 'produce' },
      { name: 'fresh coriander', amount: 0.5, unit: 'cup', aisle: 'produce' },
      { name: 'greek yogurt to serve', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'basmati rice', amount: 300, unit: 'g', aisle: 'pantry' },
    ],
  },
  {
    id: 'mediterranean-tuna-grain-bowl',
    name: 'Mediterranean Tuna Grain Bowl',
    cuisine: 'Mediterranean',
    time: '20 min',
    servings: 4,
    mealType: 'lunch',
    tags: ['quick', 'high-protein', 'meal-prep', 'high-iron'],
    makesLeftovers: true,
    notes: 'Make a big batch on Sunday. Holds for 4 days in the fridge. Add dressing only just before eating.',
    steps: [
      'Cook the farro in salted water for 25 minutes until tender with a bite. Drain and cool.',
      'In a large bowl, combine farro, tuna, cherry tomatoes, cucumber, olives, red onion, chickpeas and parsley.',
      'Whisk dressing: olive oil, lemon juice, dijon, garlic, oregano, salt and pepper.',
      'For meal prep: keep dressing separate. Portion into containers.',
      'When eating: dress, crumble feta over the top, finish with extra olive oil and lemon.',
    ],
    ingredients: [
      { name: 'pearl farro (or barley)', amount: 250, unit: 'g', aisle: 'pantry' },
      { name: 'tinned tuna in olive oil, drained', amount: 320, unit: 'g', aisle: 'pantry' },
      { name: 'cherry tomatoes, halved', amount: 300, unit: 'g', aisle: 'produce' },
      { name: 'cucumber, diced', amount: 1, unit: '', aisle: 'produce' },
      { name: 'kalamata olives', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'red onion, thinly sliced', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'chickpeas, drained', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'fresh parsley', amount: 1, unit: 'cup', aisle: 'produce' },
      { name: 'feta', amount: 150, unit: 'g', aisle: 'dairy' },
      { name: 'olive oil', amount: 5, unit: 'tbsp', aisle: 'pantry' },
      { name: 'lemon juice', amount: 3, unit: 'tbsp', aisle: 'produce' },
      { name: 'dijon mustard', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'garlic clove, minced', amount: 1, unit: '', aisle: 'produce' },
      { name: 'dried oregano', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'black-bean-quinoa-burrito-bowl',
    name: 'Black Bean & Quinoa Burrito Bowls',
    cuisine: 'Mexican',
    time: '30 min',
    servings: 4,
    mealType: 'lunch',
    tags: ['veggie', 'high-protein', 'high-iron', 'meal-prep', 'freezer-friendly'],
    makesLeftovers: true,
    notes: 'Smoky, satisfying, batch-cook champion. Build bowls fresh each day with toppings of choice.',
    steps: [
      'Cook quinoa in stock for 12 minutes until tender. Drain if needed.',
      'In a pan, heat oil. Add onion and pepper, cook 5 minutes.',
      'Add garlic, smoked paprika, cumin and chili powder. Cook 1 minute.',
      'Add black beans, sweetcorn and a splash of water. Simmer 5 minutes. Squeeze in lime, season.',
      'For meal prep: portion the quinoa and beans into 4 containers. Top with avocado, salsa, jalapeño and coriander only when eating.',
    ],
    ingredients: [
      { name: 'quinoa', amount: 250, unit: 'g', aisle: 'pantry' },
      { name: 'vegetable stock', amount: 500, unit: 'ml', aisle: 'pantry' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'red onion, diced', amount: 1, unit: '', aisle: 'produce' },
      { name: 'red bell pepper, diced', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic cloves, minced', amount: 3, unit: '', aisle: 'produce' },
      { name: 'smoked paprika', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'ground cumin', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'chili powder', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black beans, drained', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'tinned sweetcorn, drained', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'limes', amount: 2, unit: '', aisle: 'produce' },
      { name: 'avocado', amount: 2, unit: '', aisle: 'produce' },
      { name: 'tomato salsa', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'fresh coriander', amount: 0.5, unit: 'cup', aisle: 'produce' },
      { name: 'pickled jalapeños', amount: 50, unit: 'g', aisle: 'pantry' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // Snacks
  // ────────────────────────────────────────────────────────────
  {
    id: 'apple-almond-butter',
    name: 'Apple with Almond Butter',
    cuisine: 'Snack',
    time: '2 min',
    servings: 1,
    mealType: 'snack',
    tags: ['quick', 'veggie', 'high-protein'],
    makesLeftovers: false,
    notes: 'Crunchy + creamy. Add cinnamon for extra warmth.',
    steps: [
      'Slice the apple into wedges, removing the core.',
      'Spread or dollop almond butter over the slices.',
      'Sprinkle with cinnamon if using.',
    ],
    ingredients: [
      { name: 'apple', amount: 1, unit: '', aisle: 'produce' },
      { name: 'almond butter', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'cinnamon (optional)', amount: 0.25, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'greek-yogurt-honey-nuts',
    name: 'Greek Yogurt with Honey & Nuts',
    cuisine: 'Snack',
    time: '3 min',
    servings: 1,
    mealType: 'snack',
    tags: ['quick', 'high-protein', 'veggie'],
    makesLeftovers: false,
    notes: '20g+ protein per bowl. Add berries if you have them.',
    steps: [
      'Spoon yogurt into a bowl.',
      'Drizzle honey over the top.',
      'Scatter chopped walnuts (or your favourite nuts).',
    ],
    ingredients: [
      { name: 'greek yogurt 0% or 2%', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'honey', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'mixed nuts, chopped', amount: 20, unit: 'g', aisle: 'pantry' },
    ],
  },
  {
    id: 'avocado-toast-snack',
    name: 'Avocado on Toast',
    cuisine: 'Snack',
    time: '5 min',
    servings: 1,
    mealType: 'snack',
    tags: ['quick', 'veggie'],
    makesLeftovers: false,
    notes: 'A classic. Add chili flakes and a squeeze of lemon if you like.',
    steps: [
      'Toast the bread until golden.',
      'Mash the avocado roughly with a fork. Season with salt and a squeeze of lemon.',
      'Pile the avocado onto the toast. Finish with chili flakes and a drizzle of olive oil.',
    ],
    ingredients: [
      { name: 'sourdough bread', amount: 2, unit: 'slices', aisle: 'bakery' },
      { name: 'avocado', amount: 1, unit: '', aisle: 'produce' },
      { name: 'lemon', amount: 0.25, unit: '', aisle: 'produce' },
      { name: 'chili flakes', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'olive oil', amount: 1, unit: 'tsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'energy-balls',
    name: 'Date & Peanut Butter Energy Balls',
    cuisine: 'Snack',
    time: '10 min + chill',
    servings: 12,
    mealType: 'snack',
    tags: ['veggie', 'high-protein', 'meal-prep', 'freezer-friendly'],
    makesLeftovers: true,
    notes: 'Makes 12 balls — keeps in the fridge for 2 weeks, freezer for 3 months. Grab and go.',
    steps: [
      'In a food processor, blend the dates until they form a paste.',
      'Add oats, peanut butter, cocoa, chia seeds, vanilla and salt. Pulse until combined.',
      'If the mix is too sticky, add a tablespoon more oats. Too dry — a splash of water.',
      'Roll into balls (about 1 tbsp each), then roll in desiccated coconut or extra cocoa.',
      'Chill in the fridge for 30 minutes before eating.',
    ],
    ingredients: [
      { name: 'medjool dates, pitted', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'rolled oats', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'natural peanut butter', amount: 80, unit: 'g', aisle: 'pantry' },
      { name: 'cocoa powder', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'chia seeds', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vanilla extract', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'sea salt', amount: 0.25, unit: 'tsp', aisle: 'spices' },
      { name: 'desiccated coconut, for rolling', amount: 30, unit: 'g', aisle: 'pantry' },
    ],
  },
  {
    id: 'hummus-veggie-plate',
    name: 'Hummus & Veggie Plate',
    cuisine: 'Snack',
    time: '5 min',
    servings: 2,
    mealType: 'snack',
    tags: ['quick', 'veggie', 'high-iron'],
    makesLeftovers: false,
    notes: 'A proper snack plate. Use shop-bought hummus or whatever you have.',
    steps: [
      'Cut the carrots, cucumber and peppers into sticks.',
      'Halve the cherry tomatoes.',
      'Spoon hummus into a bowl, drizzle with olive oil and a dust of paprika.',
      'Arrange the veggies around the bowl with a pile of olives. Serve.',
    ],
    ingredients: [
      { name: 'hummus', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'carrot', amount: 1, unit: '', aisle: 'produce' },
      { name: 'cucumber', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'red bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'cherry tomatoes', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'olives', amount: 50, unit: 'g', aisle: 'pantry' },
      { name: 'olive oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sweet paprika', amount: 0.25, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'cottage-cheese-berries',
    name: 'Cottage Cheese Bowl with Berries',
    cuisine: 'Snack',
    time: '2 min',
    servings: 1,
    mealType: 'snack',
    tags: ['quick', 'high-protein', 'veggie'],
    makesLeftovers: false,
    notes: '25g+ protein. The savoury-sweet thing works — trust it.',
    steps: [
      'Scoop cottage cheese into a bowl.',
      'Top with berries, a drizzle of honey, and a scatter of seeds.',
      'Crack black pepper over the top (yes, really — it works).',
    ],
    ingredients: [
      { name: 'cottage cheese', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'mixed berries', amount: 80, unit: 'g', aisle: 'produce' },
      { name: 'honey', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'pumpkin or sunflower seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'black pepper', amount: 1, unit: 'pinch', aisle: 'spices' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // High-protein breakfasts
  // ────────────────────────────────────────────────────────────
  {
    id: 'protein-banana-egg-pancakes',
    name: 'Protein, Banana & Egg Pancakes',
    cuisine: 'Breakfast',
    time: '10 min',
    servings: 2,
    mealType: 'breakfast',
    tags: ['high-protein', 'quick', 'gluten-free', 'veggie'],
    makesLeftovers: false,
    notes: '35g+ protein per stack. The banana binds everything and adds sweetness without sugar.',
    steps: [
      'Mash the bananas thoroughly in a bowl until almost smooth.',
      'Whisk in the eggs, then stir in the protein powder, oats and cinnamon. Let the batter sit for 2 minutes to thicken.',
      'Heat a non-stick pan over medium-low heat with a little butter or oil.',
      'Ladle small pancakes (about 8cm) into the pan. Cook 2-3 minutes until bubbles form on top and the edges set, then flip and cook another 1-2 minutes.',
      'Stack and top with berries, a drizzle of nut butter and a splash of maple syrup.',
    ],
    ingredients: [
      { name: 'banana', amount: 2, unit: '', aisle: 'produce' },
      { name: 'egg', amount: 4, unit: '', aisle: 'dairy' },
      { name: 'vanilla protein powder', amount: 50, unit: 'g', aisle: 'pantry' },
      { name: 'rolled oats', amount: 40, unit: 'g', aisle: 'pantry' },
      { name: 'ground cinnamon', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'butter for the pan', amount: 1, unit: 'tsp', aisle: 'dairy' },
      { name: 'mixed berries', amount: 80, unit: 'g', aisle: 'produce' },
      { name: 'almond or peanut butter', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'maple syrup', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'high-protein-omelette',
    name: 'High-Protein Veggie Omelette',
    cuisine: 'Breakfast',
    time: '12 min',
    servings: 1,
    mealType: 'breakfast',
    tags: ['high-protein', 'quick', 'veggie', 'low-carb'],
    makesLeftovers: false,
    notes: 'Around 40g protein. The cottage cheese melts into pockets and keeps it tender — trust it.',
    steps: [
      'Whisk the eggs and egg whites with a pinch of salt and pepper.',
      'Heat butter in a non-stick pan over medium heat. Add the spinach, cherry tomatoes and spring onion. Cook 1-2 minutes until the spinach wilts.',
      'Pour in the eggs and let them set on the bottom for 30 seconds.',
      'Scatter the cottage cheese and feta across one half of the omelette. Gently drag the edges to the centre with a spatula, tilting the pan so raw egg flows underneath.',
      'When mostly set but still slightly glossy, fold the omelette over and slide onto a plate. Top with chives and chili flakes.',
    ],
    ingredients: [
      { name: 'egg', amount: 3, unit: '', aisle: 'dairy' },
      { name: 'egg whites', amount: 100, unit: 'ml', aisle: 'dairy' },
      { name: 'cottage cheese', amount: 60, unit: 'g', aisle: 'dairy' },
      { name: 'feta', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'baby spinach', amount: 30, unit: 'g', aisle: 'produce' },
      { name: 'cherry tomato', amount: 6, unit: '', aisle: 'produce' },
      { name: 'spring onion', amount: 1, unit: '', aisle: 'produce' },
      { name: 'chives', amount: 1, unit: 'tbsp', aisle: 'produce' },
      { name: 'butter for the pan', amount: 1, unit: 'tsp', aisle: 'dairy' },
      { name: 'chili flakes', amount: 0.25, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'spiced-beef-breakfast-bowl',
    name: 'Spiced Beef Breakfast Bowl with Feta',
    cuisine: 'Tex-Mex',
    time: '15 min',
    servings: 2,
    mealType: 'breakfast',
    tags: ['high-protein', 'high-fat', 'low-carb', 'quick', 'gluten-free'],
    makesLeftovers: false,
    notes: '40g+ protein, eats like a savoury breakfast bowl. The runny yolk into the spiced beef is the whole point — set a timer for the eggs.',
    steps: [
      'Bring a small pan of water to a boil. Gently lower in the eggs and boil for 6 minutes 30 seconds for jammy yolks. Drain, run under cold water, then peel.',
      'Heat olive oil in a wide pan over medium-high heat. Add the beef mince and break it up with a wooden spoon. Cook for 3-4 minutes, undisturbed at first to get a proper sear on the bottom.',
      'Stir in the cumin, sweet paprika, smoked paprika, garlic powder, cayenne, dried oregano, salt and pepper. Cook another 3-4 minutes, breaking the mince up further, until it\'s deeply browned and crispy in places. Don\'t rush this — the crispy edges are everything.',
      'Meanwhile, slice the red bell pepper into batons. Cut the cucumber into thick batons. Peel the carrots and slice into batons (or use a vegetable peeler for ribbons).',
      'Divide the spiced beef between two bowls. Crumble the feta over the top — the residual heat will soften it slightly. Halve the eggs and place two halves on each bowl.',
      'Arrange the raw veg alongside the beef. Scatter chopped coriander, give a generous squeeze of lemon, and finish with a crack of black pepper. Add a dollop of yogurt if using.',
    ],
    ingredients: [
      { name: 'beef mince (5%+ fat)', amount: 300, unit: 'g', aisle: 'meat' },
      { name: 'egg', amount: 2, unit: '', aisle: 'dairy' },
      { name: 'feta', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'red bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'cucumber', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'carrot', amount: 2, unit: '', aisle: 'produce' },
      { name: 'fresh coriander', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'lemon', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'olive oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'sweet paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'smoked paprika', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'garlic powder', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'cayenne pepper', amount: 0.25, unit: 'tsp', aisle: 'spices' },
      { name: 'dried oregano', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'greek yogurt (optional)', amount: 100, unit: 'g', aisle: 'dairy' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // High-fibre
  // ────────────────────────────────────────────────────────────
  {
    id: 'overnight-oats-chia-berries',
    name: 'Overnight Oats with Chia & Berries',
    cuisine: 'Breakfast',
    time: '5 min + overnight',
    servings: 2,
    mealType: 'breakfast',
    tags: ['high-fibre', 'high-protein', 'meal-prep', 'veggie'],
    makesLeftovers: true,
    notes: '12g+ fibre. Make 4 jars on Sunday — eat them through the week. Add berries fresh in the morning.',
    steps: [
      'In a jar or container, combine the oats, chia seeds, protein powder (if using) and cinnamon.',
      'Pour in the milk and yogurt, then add the honey or maple syrup. Stir thoroughly until no dry oats remain.',
      'Seal and refrigerate overnight (at least 6 hours).',
      'In the morning, give it a stir. If it\'s too thick, splash in more milk. Top with berries, a spoon of nut butter and seeds.',
    ],
    ingredients: [
      { name: 'rolled oats', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'chia seeds', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vanilla protein powder', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'ground cinnamon', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'milk', amount: 300, unit: 'ml', aisle: 'dairy' },
      { name: 'greek yogurt', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'honey or maple syrup', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'mixed berries', amount: 120, unit: 'g', aisle: 'produce' },
      { name: 'almond or peanut butter', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'pumpkin or sunflower seeds', amount: 2, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'roasted-root-quinoa-bowl',
    name: 'Roasted Root Veg & Quinoa Bowl',
    cuisine: 'Sheet pan',
    time: '40 min',
    servings: 2,
    mealType: 'lunch',
    tags: ['high-fibre', 'high-iron', 'veggie', 'meal-prep', 'gluten-free'],
    makesLeftovers: true,
    notes: '15g+ fibre. Roast extra veg and use it for lunches all week. The tahini dressing is the soul of this bowl.',
    steps: [
      'Heat the oven to 220°C. Cut the sweet potato, carrots, parsnips and red onion into chunks.',
      'Spread the veg on a baking tray, drizzle with olive oil and toss with cumin, paprika, salt and pepper. Roast for 25-30 minutes until caramelised at the edges.',
      'Meanwhile, rinse the quinoa and cook in salted water (1:2 ratio) for 15 minutes, until the little tails appear. Drain and fluff.',
      'Whisk the tahini with lemon juice, garlic, a pinch of salt and just enough warm water to loosen it into a pourable dressing.',
      'Massage the kale with a little olive oil and a squeeze of lemon until softened.',
      'Build bowls: quinoa, then roasted veg, then kale, then chickpeas. Drizzle with tahini dressing, scatter pomegranate seeds and pumpkin seeds.',
    ],
    ingredients: [
      { name: 'sweet potato', amount: 1, unit: 'large', aisle: 'produce' },
      { name: 'carrot', amount: 3, unit: '', aisle: 'produce' },
      { name: 'parsnip', amount: 2, unit: '', aisle: 'produce' },
      { name: 'red onion', amount: 1, unit: '', aisle: 'produce' },
      { name: 'quinoa', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'tinned chickpeas, drained', amount: 240, unit: 'g', aisle: 'pantry' },
      { name: 'kale', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'tahini', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic', amount: 1, unit: 'clove', aisle: 'produce' },
      { name: 'pomegranate seeds', amount: 50, unit: 'g', aisle: 'produce' },
      { name: 'pumpkin seeds', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'olive oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'sweet paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'black-bean-sweet-potato-chili',
    name: 'Black Bean & Sweet Potato Chili',
    cuisine: 'Mexican-inspired',
    time: '45 min',
    servings: 4,
    mealType: 'dinner',
    tags: ['high-fibre', 'veggie', 'one-pot', 'meal-prep', 'freezer-friendly'],
    makesLeftovers: true,
    notes: '14g+ fibre per bowl, gets better the next day. Freezes beautifully — double it.',
    steps: [
      'Heat olive oil in a large pot over medium heat. Add the onion and cook for 4-5 minutes until softening.',
      'Add the garlic, sweet potato, peppers, cumin, smoked paprika, chipotle and oregano. Cook another 2 minutes, stirring, until fragrant.',
      'Tip in the tinned tomatoes, black beans, kidney beans, stock and a generous pinch of salt. Bring to a simmer.',
      'Cover and cook for 25 minutes, until the sweet potato is tender. Uncover for the last 5 minutes to thicken.',
      'Stir in the lime juice and a handful of coriander. Taste and adjust salt.',
      'Serve in bowls topped with yogurt, more coriander, avocado, and a wedge of lime.',
    ],
    ingredients: [
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'onion', amount: 1, unit: 'large', aisle: 'produce' },
      { name: 'garlic', amount: 4, unit: 'cloves', aisle: 'produce' },
      { name: 'sweet potato', amount: 600, unit: 'g', aisle: 'produce' },
      { name: 'red bell pepper', amount: 2, unit: '', aisle: 'produce' },
      { name: 'ground cumin', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'smoked paprika', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'chipotle paste or chili powder', amount: 1, unit: 'tbsp', aisle: 'spices' },
      { name: 'dried oregano', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'tinned tomatoes', amount: 400, unit: 'g', aisle: 'pantry' },
      { name: 'tinned black beans, drained', amount: 480, unit: 'g', aisle: 'pantry' },
      { name: 'tinned kidney beans, drained', amount: 240, unit: 'g', aisle: 'pantry' },
      { name: 'vegetable stock', amount: 400, unit: 'ml', aisle: 'pantry' },
      { name: 'lime', amount: 2, unit: '', aisle: 'produce' },
      { name: 'fresh coriander', amount: 30, unit: 'g', aisle: 'produce' },
      { name: 'greek yogurt', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'avocado', amount: 2, unit: '', aisle: 'produce' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // Fresh & light (fruits / vegetables)
  // ────────────────────────────────────────────────────────────
  {
    id: 'tropical-fruit-yogurt-bowl',
    name: 'Tropical Fruit & Yogurt Bowl',
    cuisine: 'Breakfast',
    time: '5 min',
    servings: 2,
    mealType: 'breakfast',
    tags: ['quick', 'high-protein', 'veggie', 'fresh'],
    makesLeftovers: false,
    notes: 'Brighter than a smoothie, more substantial than fruit alone. Use whatever\'s ripe.',
    steps: [
      'Cut the mango, pineapple and papaya (or whatever tropical fruit you have) into bite-sized chunks.',
      'Halve the strawberries. Slice the kiwi.',
      'Divide the yogurt between two bowls.',
      'Pile the fruit on top in colourful sections. Scatter granola, coconut flakes and chia seeds. Drizzle with honey and a squeeze of lime.',
    ],
    ingredients: [
      { name: 'greek yogurt', amount: 300, unit: 'g', aisle: 'dairy' },
      { name: 'mango', amount: 1, unit: '', aisle: 'produce' },
      { name: 'pineapple chunks', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'kiwi', amount: 2, unit: '', aisle: 'produce' },
      { name: 'strawberries', amount: 150, unit: 'g', aisle: 'produce' },
      { name: 'granola', amount: 60, unit: 'g', aisle: 'pantry' },
      { name: 'coconut flakes', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'chia seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'lime', amount: 0.5, unit: '', aisle: 'produce' },
    ],
  },
  {
    id: 'mediterranean-veg-platter',
    name: 'Mediterranean Veg Platter',
    cuisine: 'Mezze',
    time: '15 min',
    servings: 2,
    mealType: 'lunch',
    tags: ['veggie', 'high-fibre', 'fresh', 'quick', 'no-cook'],
    makesLeftovers: false,
    notes: 'A graze board lunch. Mix and match what\'s in the fridge — this is just a starting structure.',
    steps: [
      'Slice the cucumber into batons. Cut the bell peppers into strips. Halve the cherry tomatoes. Slice the radishes thinly.',
      'Pit the olives if needed. Crumble the feta into chunks. Drain the artichokes and sundried tomatoes.',
      'Arrange everything on a big board or two large plates, grouping by colour. Add piles of hummus and tzatziki.',
      'Drizzle olive oil over the feta, scatter chopped parsley and a generous twist of black pepper.',
      'Serve with warm pita bread or crusty sourdough.',
    ],
    ingredients: [
      { name: 'cucumber', amount: 1, unit: '', aisle: 'produce' },
      { name: 'red bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'yellow bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'cherry tomato', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'radish', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'feta', amount: 150, unit: 'g', aisle: 'dairy' },
      { name: 'kalamata olives', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'artichoke hearts', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'sundried tomatoes', amount: 60, unit: 'g', aisle: 'pantry' },
      { name: 'hummus', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'tzatziki', amount: 150, unit: 'g', aisle: 'dairy' },
      { name: 'pita bread', amount: 4, unit: '', aisle: 'bakery' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'flat-leaf parsley', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'black pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // Sunday Roasts
  // ────────────────────────────────────────────────────────────
  {
    id: 'sunday-roast-chicken',
    name: 'Sunday Roast Chicken with All the Trimmings',
    cuisine: 'British',
    time: '2 hr',
    servings: 4,
    mealType: 'dinner',
    tags: ['weekend', 'comfort', 'high-protein'],
    makesLeftovers: true,
    notes: 'The full Sunday treatment — roast chicken, crispy potatoes, Yorkshires, gravy, and veg. Start the potatoes parboiling 1 hour before you want to eat.',
    steps: [
      'Take the chicken out of the fridge 1 hour before cooking to let it come to room temperature — this is critical for even roasting. Pat the skin completely dry with kitchen paper.',
      'Heat the oven to 220°C fan / 240°C conventional. Sit the chicken in a deep roasting tin. Rub the entire bird with 30g softened butter, getting under the breast skin where you can. Season generously with salt and pepper — at least 2 teaspoons of salt total. Stuff the cavity with the lemon halves, 4 garlic cloves, and the thyme sprigs.',
      'Place the chicken breast-side up. Roast at 240°C for 20 minutes to crisp the skin, then turn down to 180°C fan / 200°C conventional. Continue roasting for 1 hour for a 1.6kg bird (allow 20 min per 500g + 20 min extra). The chicken is done when a skewer in the thickest part of the thigh runs clear and the juices are no longer pink. The internal temperature should be 75°C.',
      'Meanwhile, peel and quarter the potatoes. Put them in a large pan of cold salted water, bring to a boil, then simmer for 8 minutes — they should be just starting to soften at the edges. Drain in a colander and shake them aggressively for 30 seconds — the rough, broken edges become the crispy bits later.',
      'When the chicken has 50 minutes left, heat 100g goose fat or oil in a separate roasting tin in the oven until smoking hot — about 5 minutes. Carefully tip in the potatoes (stand back, it spits), turn them to coat in the fat, and roast for 45-50 minutes, turning twice, until deep golden and crisp.',
      'For Yorkshire puddings: in a bowl, whisk 140g plain flour, 4 eggs, and 200ml milk to a smooth batter. Season with salt. Let it rest for at least 30 minutes. Heat the oven to 220°C fan for the Yorkshires. Put a teaspoon of oil into each hole of a 12-hole muffin tin and heat in the oven for 5 minutes until smoking. Pour the batter in (it should sizzle violently), then bake for 20-25 minutes until risen and bronzed. Do not open the oven door during cooking.',
      'When the chicken comes out, transfer it to a board and tent loosely with foil. Rest for at least 20 minutes — this lets the juices redistribute so the meat stays moist when you carve it. While it rests, finish the gravy and veg.',
      'For gravy: pour off most of the fat from the chicken tin, leaving the dark sticky bits and juices. Place the tin over medium heat on the hob. Stir in 2 tablespoons of plain flour and cook for 1 minute. Gradually whisk in 600ml of hot chicken stock, scraping the base of the tin. Add a splash of white wine if you have it. Simmer for 5 minutes until thickened. Strain into a jug.',
      'Meanwhile cook the veg: steam the carrots for 8 minutes and the broccoli for 4 minutes — they should be tender with a slight bite. Toss with a knob of butter and salt.',
      'Carve the chicken: remove the legs first, separate thigh from drumstick. Then take each breast off the carcass in one piece and slice across the grain. Serve everything together — potatoes, Yorkshires, veg, chicken — with the hot gravy poured over.',
    ],
    ingredients: [
      { name: 'whole chicken', amount: 1.6, unit: 'kg', aisle: 'meat' },
      { name: 'butter, softened', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic', amount: 4, unit: 'cloves', aisle: 'produce' },
      { name: 'fresh thyme', amount: 6, unit: 'sprigs', aisle: 'produce' },
      { name: 'maris piper or king edward potato', amount: 1.2, unit: 'kg', aisle: 'produce' },
      { name: 'goose fat or vegetable oil', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'plain flour', amount: 140, unit: 'g', aisle: 'pantry' },
      { name: 'egg', amount: 4, unit: '', aisle: 'dairy' },
      { name: 'milk', amount: 200, unit: 'ml', aisle: 'dairy' },
      { name: 'chicken stock', amount: 600, unit: 'ml', aisle: 'pantry' },
      { name: 'plain flour (for gravy)', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'white wine (optional)', amount: 100, unit: 'ml', aisle: 'drinks' },
      { name: 'carrot', amount: 500, unit: 'g', aisle: 'produce' },
      { name: 'tenderstem broccoli', amount: 300, unit: 'g', aisle: 'produce' },
      { name: 'sea salt', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'sunday-roast-gammon',
    name: 'Sunday Roast Gammon with Marmalade Glaze',
    cuisine: 'British',
    time: '3 hr',
    servings: 6,
    mealType: 'dinner',
    tags: ['weekend', 'comfort', 'high-protein', 'meal-prep'],
    makesLeftovers: true,
    notes: 'Boil-then-bake method gives you tender meat and a glossy sticky crust. The leftovers are gold for sandwiches all week.',
    steps: [
      'Place the gammon joint in a very large pot. Cover completely with cold water. Add the onion (halved), 2 carrots (roughly chopped), the bay leaves, peppercorns and cloves. The water should just cover the gammon — if not, top up.',
      'Bring to a boil over high heat, then immediately reduce to a bare simmer (small bubbles, not a rolling boil — this keeps the meat tender). Skim off any scum that rises to the surface. Simmer for 1 hour 40 minutes for a 2kg joint (allow 20 minutes per 500g + 20 minutes extra).',
      'Meanwhile, prepare the rest of the meal. Peel and quarter the potatoes, put in a pan of cold salted water, bring to the boil and parboil for 8 minutes. Drain and shake roughly to break up the edges. Set aside.',
      'Heat the oven to 200°C fan / 220°C conventional. Once the gammon is cooked, lift it out carefully and let it rest 10 minutes — it is easier to handle. Place it in a roasting tin.',
      'Cut away the skin with a sharp knife, leaving as much of the white fat layer as possible (this is what crisps up beautifully). Score the fat in a diamond pattern with cuts about 1cm apart, going only into the fat — not the meat. Press a clove into the centre of each diamond.',
      'In a small bowl, mix 4 tablespoons orange marmalade, 2 tablespoons brown sugar, 1 tablespoon Dijon mustard, and 1 tablespoon whisky or cider vinegar. Spoon this glaze all over the scored fat, making sure it gets into the diamond cuts.',
      'Heat 100g goose fat or oil in a roasting tin in the oven for 5 minutes until smoking. Tip in the potatoes, turn to coat, and roast for 40-45 minutes alongside the gammon (in a separate tin) until deep golden and crisp.',
      'Roast the gammon for 25-30 minutes, basting with the glaze every 10 minutes. The fat should be deep amber and lacquered. If the top is darkening too fast, cover loosely with foil. Internal temp should be 65°C.',
      'Rest the gammon for 15 minutes before carving — this is non-negotiable for juicy slices.',
      'Steam the cabbage and carrots: cabbage for 4 minutes, carrots for 8 minutes. Toss the cabbage with butter, salt and a squeeze of lemon. Toss the carrots with butter and a drizzle of honey.',
      'For the parsley sauce: melt 30g butter in a small pan, whisk in 30g plain flour and cook 1 minute. Gradually whisk in 400ml warm milk until smooth and thickened, about 5 minutes. Stir in a handful of finely chopped parsley, salt and pepper. This is the classic British gammon partner — do not skip it.',
      'Carve the gammon in slices across the grain. Serve with the crispy potatoes, glazed carrots, cabbage, and parsley sauce.',
    ],
    ingredients: [
      { name: 'unsmoked gammon joint', amount: 2, unit: 'kg', aisle: 'meat' },
      { name: 'onion', amount: 1, unit: 'large', aisle: 'produce' },
      { name: 'carrot', amount: 2, unit: '', aisle: 'produce' },
      { name: 'bay leaves', amount: 3, unit: '', aisle: 'spices' },
      { name: 'black peppercorns', amount: 1, unit: 'tbsp', aisle: 'spices' },
      { name: 'whole cloves', amount: 25, unit: '', aisle: 'spices' },
      { name: 'orange marmalade', amount: 4, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soft brown sugar', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'dijon mustard', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'whisky or cider vinegar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'maris piper or king edward potato', amount: 1.5, unit: 'kg', aisle: 'produce' },
      { name: 'goose fat or vegetable oil', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'savoy cabbage', amount: 1, unit: 'small', aisle: 'produce' },
      { name: 'carrot (for roasting)', amount: 600, unit: 'g', aisle: 'produce' },
      { name: 'butter', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'plain flour', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'milk', amount: 400, unit: 'ml', aisle: 'dairy' },
      { name: 'flat-leaf parsley', amount: 30, unit: 'g', aisle: 'produce' },
      { name: 'honey', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'full-welsh-breakfast',
    name: 'Full Welsh Breakfast',
    cuisine: 'Welsh',
    time: '40 min',
    servings: 2,
    mealType: 'breakfast',
    tags: ['weekend', 'comfort', 'high-protein'],
    makesLeftovers: false,
    notes: 'Like a Full English but with laverbread, cockles, and Glamorgan sausage. Choreography is everything — read all steps before starting.',
    steps: [
      'Heat the oven to 100°C — you will keep finished items warm in there as you go. Put two plates in to warm too.',
      'Start with the Glamorgan sausages (they take longest). In a bowl, combine 150g grated Caerphilly cheese, 80g breadcrumbs, 1 egg yolk, 2 finely chopped spring onions, 1 tsp Dijon mustard, and a good pinch of salt and pepper. Mix to a stiff paste — if too dry, add a splash of milk. Shape into 4 sausages. Lightly beat the remaining egg white. Dip each sausage in the egg white, then roll in extra breadcrumbs. Chill 10 minutes if you have time.',
      'Get a large frying pan going over medium heat with a tablespoon of oil. Fry the Glamorgan sausages, turning, for 8-10 minutes until evenly golden all over. Transfer to a plate in the warm oven.',
      'In the same pan (do not clean it), add the bacon rashers. Fry over medium-high heat for 3-4 minutes per side until crispy at the edges. Move to the oven plate.',
      'Add the black pudding slices to the bacon fat. Fry for 2 minutes per side — they should be crisp on the outside and still moist within. Add the laverbread (Welsh seaweed paste) to the pan in small dollops mixed with a handful of oatmeal — it will form little patties. Fry for 2 minutes each side. Move both to the oven.',
      'Halve the tomatoes. Add to the pan cut-side down with a knob of butter. Fry for 3-4 minutes until charred, then flip and cook the skin side for 2 more minutes. Squeeze of lemon over them. Into the oven.',
      'Slice the mushrooms thickly. Add another knob of butter and cook the mushrooms over medium-high heat for 5-6 minutes until deeply golden — do not crowd the pan or they will steam. Into the oven.',
      'Heat the cockles in a small pan with a splash of water, a knob of butter, and a pinch of chopped parsley for 2 minutes until warmed through. Set aside.',
      'For the eggs: melt butter in a clean non-stick pan over low heat. Crack the eggs in carefully and cook for 3-4 minutes — the whites should be set but the yolks still runny. Spoon hot butter over the whites to set the tops.',
      'Toast the bread (preferably proper Welsh bara or thick-cut sourdough) and butter generously.',
      'Plate everything: a sausage, 2 rashers of bacon, 2 slices of black pudding, a laverbread patty, charred tomato, mushrooms, cockles, fried egg, toast. Serve immediately with a strong cup of tea.',
    ],
    ingredients: [
      { name: 'caerphilly cheese', amount: 150, unit: 'g', aisle: 'dairy' },
      { name: 'fresh breadcrumbs', amount: 80, unit: 'g', aisle: 'bakery' },
      { name: 'egg', amount: 5, unit: '', aisle: 'dairy' },
      { name: 'spring onion', amount: 2, unit: '', aisle: 'produce' },
      { name: 'dijon mustard', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'streaky bacon', amount: 6, unit: 'rashers', aisle: 'meat' },
      { name: 'black pudding', amount: 4, unit: 'slices', aisle: 'meat' },
      { name: 'laverbread', amount: 100, unit: 'g', aisle: 'fish' },
      { name: 'pinhead oatmeal', amount: 50, unit: 'g', aisle: 'pantry' },
      { name: 'cockles', amount: 100, unit: 'g', aisle: 'fish' },
      { name: 'large tomato', amount: 2, unit: '', aisle: 'produce' },
      { name: 'chestnut mushroom', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'butter', amount: 60, unit: 'g', aisle: 'dairy' },
      { name: 'sourdough or bara bread', amount: 4, unit: 'thick slices', aisle: 'bakery' },
      { name: 'lemon', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'fresh parsley', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // Asian soups & noodles, papaya salad, aphrodisiac
  // ────────────────────────────────────────────────────────────
  {
    id: 'tantan-ramen',
    name: 'Tan Tan Ramen',
    cuisine: 'Japanese',
    time: '45 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['comfort', 'high-protein', 'spicy'],
    makesLeftovers: false,
    notes: 'Sesame-rich, gently spicy. The trick is building the chili oil and the sesame broth separately, then assembling at the bowl.',
    steps: [
      'Start by making the spicy pork topping. Heat 1 tablespoon vegetable oil in a wide pan over medium-high heat. Add 250g pork mince, breaking it up with a wooden spoon. Cook for 4-5 minutes until deeply browned and crispy in places — do not rush this stage.',
      'Add 3 finely minced garlic cloves, a 2cm piece of ginger (grated), and 2 chopped spring onion whites. Cook 1 minute until fragrant. Stir in 2 tablespoons doubanjiang (Sichuan chili bean paste), 1 tablespoon miso, 1 tablespoon soy sauce, 1 teaspoon sugar, and 1 teaspoon ground Sichuan pepper. Cook for another 2 minutes until the mince is glossy and coated. Take off the heat and set aside.',
      'For the chili oil drizzle: in a small heatproof bowl, combine 2 tablespoons Korean chili flakes (gochugaru), 1 tablespoon white sesame seeds, 1 sliced garlic clove, and a pinch of salt. Heat 4 tablespoons neutral oil in a small pan with a star anise until it shimmers and just begins to smoke. Carefully pour over the chili mixture — it should bubble dramatically. Stir, then let cool.',
      'For the sesame broth base: in a small saucepan, whisk together 4 tablespoons tahini, 2 tablespoons soy sauce, 1 tablespoon rice vinegar, 1 teaspoon sugar, and 1 teaspoon sesame oil. This will be divided between the bowls — it does not need to be heated yet.',
      'Bring a large pot of unsalted water to a rolling boil for the noodles. In a separate pot, bring 800ml chicken or vegetable stock to a simmer and keep hot.',
      'Quickly blanch the bok choy in the noodle water for 90 seconds, then lift out with a slotted spoon and set aside.',
      'Drop the ramen noodles into the boiling water. Fresh noodles cook in 2-3 minutes, dried ones follow the packet (usually 3-4 minutes). Stir to prevent sticking.',
      'Now assemble: in each warmed bowl, place 2 tablespoons of the sesame broth base. Ladle 350ml of the hot stock over the top and whisk vigorously to combine.',
      'Drain the noodles thoroughly (no excess starchy water) and divide between the bowls. Pile the spicy pork mince on top in a heap on one side. Add the bok choy alongside.',
      'Top each bowl with a soft-boiled egg (halved), a sprinkle of toasted sesame seeds, chopped spring onion greens, and a generous spoonful of the chili oil drizzle. Serve immediately while everything is piping hot.',
    ],
    ingredients: [
      { name: 'fresh ramen noodles', amount: 300, unit: 'g', aisle: 'pantry' },
      { name: 'pork mince', amount: 250, unit: 'g', aisle: 'meat' },
      { name: 'garlic', amount: 4, unit: 'cloves', aisle: 'produce' },
      { name: 'fresh ginger', amount: 3, unit: 'cm piece', aisle: 'produce' },
      { name: 'spring onion', amount: 4, unit: '', aisle: 'produce' },
      { name: 'doubanjiang (sichuan chili bean paste)', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'white miso paste', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soy sauce', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sugar', amount: 2, unit: 'tsp', aisle: 'pantry' },
      { name: 'ground sichuan pepper', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'gochugaru (korean chili flakes)', amount: 2, unit: 'tbsp', aisle: 'spices' },
      { name: 'star anise', amount: 1, unit: '', aisle: 'spices' },
      { name: 'tahini', amount: 4, unit: 'tbsp', aisle: 'pantry' },
      { name: 'rice vinegar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'white sesame seeds', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'chicken or vegetable stock', amount: 800, unit: 'ml', aisle: 'pantry' },
      { name: 'bok choy', amount: 2, unit: '', aisle: 'produce' },
      { name: 'egg', amount: 2, unit: '', aisle: 'dairy' },
      { name: 'vegetable oil', amount: 5, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'tom-yum-soup',
    name: 'Tom Yum Goong (Hot & Sour Prawn Soup)',
    cuisine: 'Thai',
    time: '30 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['quick', 'high-protein', 'spicy', 'low-carb'],
    makesLeftovers: false,
    notes: 'Sour from lime, hot from chili, salty from fish sauce, aromatic from lemongrass. The four pillars of Thai cooking in one bowl.',
    steps: [
      'Peel and devein the prawns, keeping the shells and heads — these go into the stock first to make it taste of the sea. Set the peeled prawns aside in the fridge.',
      'Heat 1 tablespoon vegetable oil in a large saucepan over medium-high heat. Add the prawn shells and heads. Press them down with a wooden spoon and fry for 3-4 minutes, stirring, until they turn deep pink/orange and smell intensely shellfishy.',
      'Pour in 1 litre of water or chicken stock. Smash the lemongrass stalks with the back of a knife to release the oils, then cut into 5cm pieces. Add to the pot with the kaffir lime leaves (torn slightly), and a 4cm piece of galangal (or ginger if you cannot find galangal), sliced. Simmer gently for 15 minutes.',
      'Strain the broth through a fine sieve into a clean pot. Discard the solids. You should have around 800ml of fragrant clear broth — it will be a pale gold colour.',
      'Bring the strained broth back to a gentle simmer. Add the halved chestnut mushrooms (or oyster mushrooms) and cook for 3 minutes until just tender.',
      'Now build the flavour. Add 2-3 Thai bird eye chilies (lightly crushed with the back of a knife — do not chop or it will be too fiery), 2 tablespoons fish sauce, and 1 teaspoon palm sugar (or brown sugar). Stir in 2 tablespoons of nam prik pao (Thai chili paste) if using — this gives the broth a deeper, slightly smoky character.',
      'Add the prawns and cook for just 2-3 minutes — they are done when they turn from grey to bright pink and curl up. Overcooked prawns are rubbery, so watch them.',
      'Off the heat, stir in the juice of 2 limes and a handful of cherry tomatoes (halved). The lime must go in OFF the heat — boiling lime juice turns bitter.',
      'Taste and balance: it should be salty (fish sauce), sour (lime), spicy (chili), with just a whisper of sweetness. Adjust accordingly — add more of any single element until it sings.',
      'Ladle into deep bowls and scatter generously with torn coriander leaves and sliced spring onions. Serve immediately with steamed jasmine rice on the side if you like.',
    ],
    ingredients: [
      { name: 'raw king prawns, shell on', amount: 300, unit: 'g', aisle: 'fish' },
      { name: 'lemongrass', amount: 2, unit: 'stalks', aisle: 'produce' },
      { name: 'kaffir lime leaves', amount: 4, unit: '', aisle: 'produce' },
      { name: 'galangal or ginger', amount: 4, unit: 'cm piece', aisle: 'produce' },
      { name: 'thai bird eye chili', amount: 3, unit: '', aisle: 'produce' },
      { name: 'chestnut or oyster mushroom', amount: 150, unit: 'g', aisle: 'produce' },
      { name: 'cherry tomato', amount: 8, unit: '', aisle: 'produce' },
      { name: 'lime', amount: 2, unit: '', aisle: 'produce' },
      { name: 'fish sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'palm sugar', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'nam prik pao (thai chili paste)', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'fresh coriander', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'spring onion', amount: 2, unit: '', aisle: 'produce' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'chicken stock or water', amount: 1, unit: 'l', aisle: 'pantry' },
    ],
  },
  {
    id: 'papaya-salad',
    name: 'Som Tam (Green Papaya Salad)',
    cuisine: 'Thai',
    time: '15 min',
    servings: 2,
    mealType: 'lunch',
    tags: ['quick', 'veggie', 'low-carb', 'spicy', 'fresh', 'no-cook'],
    makesLeftovers: false,
    notes: 'Lime-mouth-puckering, fish-sauce-savoury, chili-burning, crunchy. Traditionally pounded in a mortar — if you do not have one, a sturdy bowl and the end of a rolling pin works.',
    steps: [
      'Peel the green papaya with a vegetable peeler. Cut it in half and scoop out any seeds. Now julienne it — either by hand into matchstick strips, or by making vertical cuts with a knife all over the surface and then shaving downward with the peeler. You want 300g of long, crisp matchsticks. Set aside in iced water to keep them crisp.',
      'If you have a mortar and pestle, this is the proper method. If not, use the largest bowl you have and a sturdy wooden spoon or pestle-like object.',
      'In the mortar, pound 2 garlic cloves and 2-3 Thai bird eye chilies (start with 2 if you are cautious, this is genuinely spicy) into a rough paste — about 10 seconds of bashing.',
      'Add the long beans (cut into 3cm pieces) and roughly bruise — you are cracking them, not pulverising. Another 5-6 firm pounds.',
      'Add the cherry tomatoes (halved). Pound lightly 3-4 times — you want them split and bleeding their juice, not destroyed.',
      'Add 2 tablespoons fish sauce, 1 tablespoon palm sugar (broken into the mortar), and the juice of 2 limes. Pound a couple more times to dissolve the sugar.',
      'Drain the papaya and add to the mortar in handfuls along with 2 tablespoons of roasted peanuts. Use the pestle to gently bruise and the spoon to fold — alternating pound, fold, pound, fold. You are marrying the dressing with the papaya without turning it to mush. About 1 minute of this.',
      'Taste and balance: it should be aggressively sour (lime), salty (fish sauce), sweet (just a little palm sugar), and spicy. If it is flat, add more lime. If it is harsh, add a touch more sugar.',
      'Pile into a bowl. Top with extra peanuts, a generous handful of torn coriander, and a wedge of lime on the side. Eat immediately — papaya salad does not keep, it is a here-and-now dish.',
    ],
    ingredients: [
      { name: 'green (unripe) papaya', amount: 300, unit: 'g', aisle: 'produce' },
      { name: 'garlic', amount: 2, unit: 'cloves', aisle: 'produce' },
      { name: 'thai bird eye chili', amount: 3, unit: '', aisle: 'produce' },
      { name: 'yard-long beans or green beans', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'cherry tomato', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'lime', amount: 2, unit: '', aisle: 'produce' },
      { name: 'fish sauce', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'palm sugar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'roasted peanuts', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'fresh coriander', amount: 1, unit: 'small bunch', aisle: 'produce' },
    ],
  },
  {
    id: 'aphrodisiac-mole-pork',
    name: 'Aphrodisiac Mole — Chocolate-Chili Pork with Roasted Figs',
    cuisine: 'Mexican-inspired',
    time: '1 hr 30 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['date-night', 'high-protein', 'special'],
    makesLeftovers: false,
    notes: 'Built around traditional aphrodisiac ingredients: dark chocolate, chili, fig, honey, almonds. Rich and deeply savoury — serve with something cold and crisp to drink.',
    steps: [
      'First make the mole sauce, which can sit for 30 minutes while you do everything else. In a dry pan over medium heat, toast 1 ancho chili and 1 chipotle chili (both dried, stems removed and seeds shaken out) for 30 seconds per side until fragrant and slightly puffed. Do not let them burn or the sauce turns bitter. Tip into a bowl and cover with hot water for 15 minutes to rehydrate.',
      'In the same dry pan, toast 30g whole almonds and 1 tablespoon sesame seeds for 2-3 minutes until lightly golden and aromatic. Tip onto a plate.',
      'Reduce heat to medium-low. Add 1 tablespoon olive oil to the pan. Add 1 small chopped onion and cook for 5-6 minutes until soft and translucent. Add 3 minced garlic cloves and cook 1 minute more.',
      'Add 1 teaspoon ground cumin, 1 teaspoon dried oregano, 1/2 teaspoon ground cinnamon, 1/4 teaspoon ground cloves, and a pinch of allspice. Cook for 30 seconds, stirring, until intensely fragrant.',
      'Tip the toasted nuts/seeds into a blender or food processor with the rehydrated chilies (drain them but reserve the soaking water). Add the onion mixture, 100g chopped tomatoes, 1 tablespoon raisins, 1 tablespoon honey, 1 tablespoon apple cider vinegar, and 150ml of the chili soaking water. Blend until completely smooth — you may need to add more water to get it moving. The sauce should be the consistency of thick double cream.',
      'Push the sauce through a fine sieve into a saucepan to make it silky. Add 30g dark chocolate (70%+ cacao) broken into pieces. Warm gently over low heat, stirring, until the chocolate melts and the sauce darkens. Season with salt to taste. Simmer 10 minutes to deepen the flavour. Keep warm.',
      'For the pork: take the pork tenderloin out of the fridge 30 minutes before cooking. Pat dry. Heat the oven to 200°C. Season the pork generously with salt, pepper, and a pinch of smoked paprika.',
      'Heat a tablespoon of oil in an ovenproof pan over high heat until shimmering. Sear the pork on all sides until deeply golden — about 2 minutes per side, 8 minutes total. Do not move it too soon, let the crust form.',
      'Transfer the whole pan to the oven and roast for 12-15 minutes until the internal temperature is 63°C (it will rise to 68°C while resting). Take out and rest on a board, loosely tented with foil, for 8 minutes.',
      'While the pork roasts, prepare the figs. Halve 6 ripe figs lengthwise. Heat 1 tablespoon butter and 1 teaspoon honey in a small ovenproof pan over medium heat. Add the figs cut-side down. Cook for 2 minutes until caramelising, then transfer to the oven for the last 5 minutes of pork cooking until soft and jammy.',
      'Slice the pork against the grain into thick medallions. Pool the mole sauce onto warmed plates, lay the pork over the top, and arrange the roasted figs alongside. Drizzle with a little more honey, scatter pomegranate seeds and toasted almond flakes, and finish with a small handful of fresh coriander leaves.',
    ],
    ingredients: [
      { name: 'pork tenderloin', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'dark chocolate (70%+)', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'dried ancho chili', amount: 1, unit: '', aisle: 'spices' },
      { name: 'dried chipotle chili', amount: 1, unit: '', aisle: 'spices' },
      { name: 'whole almonds', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'sesame seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'onion', amount: 1, unit: 'small', aisle: 'produce' },
      { name: 'garlic', amount: 3, unit: 'cloves', aisle: 'produce' },
      { name: 'ground cumin', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'dried oregano', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground cinnamon', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'ground cloves', amount: 0.25, unit: 'tsp', aisle: 'spices' },
      { name: 'ground allspice', amount: 1, unit: 'pinch', aisle: 'spices' },
      { name: 'smoked paprika', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'tinned tomatoes', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'raisins', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'honey', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'apple cider vinegar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'ripe fig', amount: 6, unit: '', aisle: 'produce' },
      { name: 'butter', amount: 1, unit: 'tbsp', aisle: 'dairy' },
      { name: 'pomegranate seeds', amount: 30, unit: 'g', aisle: 'produce' },
      { name: 'flaked almonds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'fresh coriander', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'olive oil', amount: 2, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // Show-stopper romantic date night
  // ────────────────────────────────────────────────────────────
  {
    id: 'date-scallops-brown-butter',
    name: 'Pan-Seared Scallops with Brown Butter & Capers (Starter)',
    cuisine: 'French',
    time: '15 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['date-night', 'special', 'low-carb', 'high-protein', 'quick'],
    makesLeftovers: false,
    notes: 'Six minutes of actual cooking, but every second matters. Pat the scallops absolutely dry — moisture is the enemy of sear.',
    steps: [
      'Take the scallops out of the fridge 20 minutes before cooking to let them come up in temperature. Pat them absolutely dry with kitchen paper — moisture creates steam, which prevents the golden crust you are after. Season generously with salt and a small pinch of black pepper only on one side, just before they hit the pan.',
      'Heat a heavy-based frying pan (stainless steel or cast iron, NOT non-stick) over high heat for 2 full minutes until it is ferociously hot. Add 1 tablespoon neutral oil — it should shimmer and just begin to smoke.',
      'Place the scallops in the pan seasoned-side down with 2cm of space between each. Press each one down lightly with the back of a spoon for the first 10 seconds to ensure full contact with the pan. DO NOT MOVE THEM. Cook for 90 seconds to 2 minutes — they are ready to flip when the edges are golden bronze and they release from the pan without sticking.',
      'Flip the scallops with tongs (one at a time, in the order you placed them). Add 30g unsalted butter to the pan. Cook for just 60 more seconds on the second side, basting with the butter using a spoon. The scallops should still be slightly translucent in the centre — they will keep cooking on the plate.',
      'Transfer the scallops immediately to warm plates. Keep them resting briefly.',
      'Return the pan to the heat. The butter will begin to foam, then turn from gold to amber. Watch closely — this happens in 30-45 seconds. As soon as you smell hazelnuts and see brown bits forming at the bottom, take it off the heat.',
      'Add 1 tablespoon of small capers (rinsed and drained), the juice of half a lemon, and 1 tablespoon finely chopped flat-leaf parsley. Swirl to combine.',
      'Spoon the brown butter sauce over the scallops, making sure each one gets a little of the capers and parsley. Serve immediately — these wait for no one. A glass of crisp Sancerre or Albariño alongside.',
    ],
    ingredients: [
      { name: 'fresh diver scallops (large)', amount: 6, unit: '', aisle: 'fish' },
      { name: 'unsalted butter', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'small capers in brine', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'lemon', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'flat-leaf parsley', amount: 1, unit: 'tbsp', aisle: 'produce' },
      { name: 'neutral oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'flaky sea salt', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 1, unit: 'pinch', aisle: 'spices' },
    ],
  },
  {
    id: 'date-beef-wellington',
    name: 'Beef Wellington for Two (Main)',
    cuisine: 'British',
    time: '1 hr 45 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['date-night', 'special', 'high-protein'],
    makesLeftovers: false,
    notes: 'The ultimate show-off. Use the best beef fillet you can afford — there is nowhere to hide. Plan ahead: the assembled Wellington needs 30 minutes minimum in the fridge before baking.',
    steps: [
      'Take the beef fillet out of the fridge 1 hour before cooking. Tie it with butcher twine in 3 places to keep its shape during searing — this also gives a more uniform circle when sliced.',
      'Pat the beef bone-dry. Season heavily with salt and pepper on all sides. Heat 1 tablespoon vegetable oil in a heavy-based pan over very high heat until smoking. Sear the beef for exactly 45 seconds per side — 4 sides total — until deeply browned. The interior should still be raw. Remove and brush all over with 1 tablespoon Dijon mustard while still hot. The mustard sticks and adds depth. Let cool completely.',
      'Make the mushroom duxelles: finely chop 250g chestnut mushrooms (a food processor works — pulse, do not purée). Heat a dry frying pan over medium-high heat and add the mushrooms. They will release a lot of water — keep cooking and stirring for 10-15 minutes until the pan is dry and the mushrooms are a dark, intensely-flavoured paste. Off heat, stir in 1 tablespoon chopped thyme leaves, 1 minced garlic clove, and 1 tablespoon Madeira or dry sherry. Cook for another 2 minutes to drive off the alcohol. Season and cool completely.',
      'Lay 4 slices of prosciutto on a piece of cling film, overlapping slightly, into a rectangle slightly longer than the beef. Spread the cooled mushroom duxelles evenly over the prosciutto. Untie the beef and place it along the long edge of the prosciutto.',
      'Using the cling film as a guide, roll the prosciutto and mushrooms tightly around the beef. Twist the ends of the cling film like a sweet wrapper to make a tight cylinder. Refrigerate for at least 30 minutes (or up to 4 hours) — this is essential, it sets the shape.',
      'Roll out 320g all-butter puff pastry to a rectangle 5mm thick, large enough to wrap the beef twice. Beat 1 egg with a splash of milk.',
      'Unwrap the beef parcel from the cling film and place along one long edge of the pastry. Brush the exposed pastry with egg wash. Roll the beef up in the pastry tightly. Trim excess pastry, leaving a 2cm seam — press down to seal. Tuck the ends underneath, sealing with more egg wash. Place seam-side down on a baking tray lined with parchment.',
      'Brush the entire Wellington with egg wash. Use a sharp knife to score the top in a criss-cross pattern, just into the surface of the pastry — do not cut through. Sprinkle with flaky salt. Chill 15 minutes while the oven heats.',
      'Heat the oven to 200°C fan / 220°C conventional. Brush once more with egg wash. Bake for 25-30 minutes for medium-rare. For accuracy, push a meat thermometer into the centre — 52°C is medium-rare. The pastry should be deeply golden bronze.',
      'Rest on a board for 10 minutes before slicing. Use a very sharp serrated knife and a sawing motion — do not press down or you will crush the pastry. Slice into 4 thick rounds. Serve with red wine jus, mashed potato, and steamed asparagus or tenderstem broccoli.',
    ],
    ingredients: [
      { name: 'beef fillet, centre cut', amount: 400, unit: 'g', aisle: 'meat' },
      { name: 'all-butter puff pastry', amount: 320, unit: 'g', aisle: 'frozen' },
      { name: 'prosciutto', amount: 4, unit: 'slices', aisle: 'meat' },
      { name: 'chestnut mushroom', amount: 250, unit: 'g', aisle: 'produce' },
      { name: 'fresh thyme', amount: 1, unit: 'tbsp leaves', aisle: 'produce' },
      { name: 'garlic', amount: 1, unit: 'clove', aisle: 'produce' },
      { name: 'madeira or dry sherry', amount: 1, unit: 'tbsp', aisle: 'drinks' },
      { name: 'dijon mustard', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'egg', amount: 1, unit: '', aisle: 'dairy' },
      { name: 'milk', amount: 1, unit: 'tbsp', aisle: 'dairy' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'flaky sea salt', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'date-lobster-thermidor',
    name: 'Lobster Thermidor (Alternative Main)',
    cuisine: 'French',
    time: '40 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['date-night', 'special', 'high-protein'],
    makesLeftovers: false,
    notes: 'Buttery, brandy-laced, cheese-glazed lobster. Buy pre-cooked lobsters from a good fishmonger to make this less stressful.',
    steps: [
      'Heat the oven to grill setting (250°C / 480°F). If your lobsters are alive, this recipe assumes cooked — ask your fishmonger to cook them for you. Otherwise plunge live lobsters into a large pot of boiling salted water for 8 minutes per 500g, then chill.',
      'Lay each cooked lobster on its back. Use a sharp heavy knife to split lengthwise from head to tail in one decisive cut. Remove the dark vein along the back of the tail and the small sandy sac near the head. Remove the meat from the tail and claws — keep the shells intact, they are your serving vessels. Wash the shells and dry them.',
      'Cut the lobster meat into bite-sized chunks. Set aside.',
      'Make the Thermidor sauce: melt 30g butter in a saucepan over medium heat. Add 2 finely chopped shallots and cook for 3-4 minutes until soft and translucent — no colour.',
      'Add 2 tablespoons brandy or Cognac and bring to a simmer for 30 seconds to burn off the harsh alcohol. Add 100ml dry white wine and reduce by half, about 3 minutes.',
      'Stir in 200ml double cream and 1 tablespoon English mustard. Simmer gently for 4-5 minutes until the sauce coats the back of a spoon. Off the heat, stir in 1 tablespoon chopped tarragon, the lobster chunks, and 50g grated Gruyère. Taste and season with salt, pepper, and a squeeze of lemon.',
      'Fill the empty lobster shells with the mixture. Top with another 30g grated Gruyère and 2 tablespoons fresh breadcrumbs. Dot with a few cubes of butter.',
      'Place the filled shells on a baking tray. Grill on the top shelf of the oven for 5-7 minutes until the tops are bubbling, deep golden and crisp — watch them constantly, the line between golden and burnt is 30 seconds.',
      'Serve immediately with a green salad dressed in lemon and olive oil, a hunk of crusty baguette to mop up any sauce, and the best champagne you can afford.',
    ],
    ingredients: [
      { name: 'cooked lobster', amount: 2, unit: 'whole', aisle: 'fish' },
      { name: 'unsalted butter', amount: 50, unit: 'g', aisle: 'dairy' },
      { name: 'shallot', amount: 2, unit: '', aisle: 'produce' },
      { name: 'brandy or cognac', amount: 2, unit: 'tbsp', aisle: 'drinks' },
      { name: 'dry white wine', amount: 100, unit: 'ml', aisle: 'drinks' },
      { name: 'double cream', amount: 200, unit: 'ml', aisle: 'dairy' },
      { name: 'english mustard', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'gruyère cheese', amount: 80, unit: 'g', aisle: 'dairy' },
      { name: 'fresh tarragon', amount: 1, unit: 'tbsp leaves', aisle: 'produce' },
      { name: 'fresh breadcrumbs', amount: 2, unit: 'tbsp', aisle: 'bakery' },
      { name: 'lemon', amount: 0.5, unit: '', aisle: 'produce' },
    ],
  },
  {
    id: 'date-chocolate-lava-cake',
    name: 'Chocolate Lava Cakes (Dessert)',
    cuisine: 'French',
    time: '25 min',
    servings: 2,
    mealType: 'snack',
    tags: ['date-night', 'special', 'veggie'],
    makesLeftovers: false,
    notes: 'The moment when you turn one out and the dark chocolate erupts onto the plate — that is the whole reason this dessert exists. 9 minutes of baking. Not 10. Not 8. Set a timer.',
    steps: [
      'Heat the oven to 200°C fan / 220°C conventional. Liberally butter 2 ramekins (8cm wide, about 200ml capacity each) using softened butter and a pastry brush. Dust the insides with 1 tablespoon cocoa powder, tilting and tapping out the excess. Place on a baking tray.',
      'In a heatproof bowl set over a saucepan of barely simmering water (the bowl should not touch the water), melt 100g dark chocolate (70% cacao) with 100g unsalted butter, stirring occasionally until completely smooth and glossy. Take off the heat and let cool slightly — it should still be warm but not hot.',
      'In a separate bowl, whisk together 2 whole eggs, 2 egg yolks, and 60g caster sugar for 2-3 minutes until pale, thick and the whisk leaves a clear trail in the mixture when lifted.',
      'Gently fold the chocolate mixture into the egg mixture, using a spatula and figure-of-eight movements. Keep folding until uniformly dark with no streaks of pale yellow.',
      'Sift in 30g plain flour and a pinch of salt. Fold in gently — overmixing develops the gluten and the cakes become tough. Stop as soon as the flour disappears.',
      'Divide the batter evenly between the prepared ramekins. They should be about 80% full.',
      'Bake for exactly 9 minutes — set a timer. The tops should be set with a slight wobble in the very centre, and the edges pulling away from the ramekin sides.',
      'Let the cakes rest for 60 seconds (no longer). Run a thin knife around the edge of each ramekin to release. Place a serving plate on top of each ramekin, then in one quick movement, flip both together. Lift the ramekin away.',
      'Dust with icing sugar through a fine sieve. Serve immediately with a quenelle of vanilla ice cream, a scattering of fresh raspberries, and a drizzle of raspberry coulis if you have it. Break the top open with the back of a spoon and watch the molten chocolate spill out.',
    ],
    ingredients: [
      { name: 'dark chocolate (70%)', amount: 100, unit: 'g', aisle: 'pantry' },
      { name: 'unsalted butter', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'extra butter for ramekins', amount: 10, unit: 'g', aisle: 'dairy' },
      { name: 'cocoa powder', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'egg', amount: 2, unit: '', aisle: 'dairy' },
      { name: 'egg yolk', amount: 2, unit: '', aisle: 'dairy' },
      { name: 'caster sugar', amount: 60, unit: 'g', aisle: 'pantry' },
      { name: 'plain flour', amount: 30, unit: 'g', aisle: 'pantry' },
      { name: 'icing sugar (for dusting)', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vanilla ice cream', amount: 2, unit: 'scoops', aisle: 'frozen' },
      { name: 'fresh raspberries', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'salt', amount: 1, unit: 'pinch', aisle: 'spices' },
    ],
  },
  {
    id: 'date-creme-brulee',
    name: 'Vanilla Crème Brûlée (Dessert)',
    cuisine: 'French',
    time: '30 min + 4 hr chill',
    servings: 2,
    mealType: 'snack',
    tags: ['date-night', 'special', 'veggie', 'make-ahead'],
    makesLeftovers: false,
    notes: 'Make the custards the day before — they need at least 4 hours to set, ideally overnight. Just brûlée before serving so the crack is fresh.',
    steps: [
      'Heat the oven to 150°C fan / 170°C conventional. Place 2 ramekins (about 150ml each) in a deep roasting tin.',
      'Pour 300ml double cream into a saucepan. Split a vanilla pod lengthwise with the tip of a knife and scrape the seeds into the cream. Drop the pod in too. Heat gently over medium-low heat until just steaming — do NOT boil. Take off the heat, cover, and let infuse for 10 minutes.',
      'Meanwhile, in a bowl whisk 4 egg yolks with 50g caster sugar until pale and slightly thickened — about 2 minutes by hand. The mixture should fall in ribbons.',
      'Slowly pour the warm cream into the yolk mixture in a thin stream, whisking constantly to prevent the eggs from scrambling. Strain the custard through a fine sieve into a jug — this catches any cooked egg and removes the vanilla pod.',
      'Pour the custard into the ramekins, dividing evenly. They should be filled almost to the top.',
      'Boil a kettle. Carefully pour boiling water into the roasting tin around the ramekins, until the water reaches halfway up the sides — this is a bain marie, which protects the custards from direct heat. Pour the water in at the corner of the tin, not directly onto the ramekins.',
      'Carefully transfer the tin to the oven. Bake for 25-30 minutes until the custards are set around the edges but the very centre still has a definite wobble when you nudge the ramekin — like a soft jelly.',
      'Lift the ramekins out of the water bath with tongs onto a wire rack. Cool to room temperature, then cover with cling film and refrigerate for at least 4 hours, ideally overnight.',
      'Just before serving, sprinkle 1 tablespoon of demerara sugar evenly over each custard. Tilt the ramekin gently to spread it into a thin, uniform layer — do not pile it up in one spot.',
      'Caramelise the sugar using a kitchen blowtorch — hold the flame about 5cm from the surface, moving constantly in small circles until the sugar bubbles, melts, and turns deep amber. Do not linger or it will burn bitter. If no blowtorch: place the ramekins under a very hot grill on the top shelf for 1-2 minutes — watch constantly.',
      'Let the caramelised sugar set for 2 minutes — it goes from molten to crackable in that window. Serve with a teaspoon for the satisfying first crack through the glassy top into the silken custard below.',
    ],
    ingredients: [
      { name: 'double cream', amount: 300, unit: 'ml', aisle: 'dairy' },
      { name: 'vanilla pod', amount: 1, unit: '', aisle: 'spices' },
      { name: 'egg yolk', amount: 4, unit: '', aisle: 'dairy' },
      { name: 'caster sugar', amount: 50, unit: 'g', aisle: 'pantry' },
      { name: 'demerara sugar (for brulee)', amount: 2, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  // ────────────────────────────────────────────────────────────
  // Healthy dinners / lunches
  // ────────────────────────────────────────────────────────────
  {
    id: 'salmon-teriyaki-bowl',
    name: 'Salmon Teriyaki Rice Bowl',
    cuisine: 'Japanese',
    time: '25 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['quick', 'high-protein', 'weeknight'],
    makesLeftovers: false,
    notes: 'The sauce reduces to a glossy lacquer on the salmon. Use the same sauce on chicken, tofu, or aubergine for variation.',
    steps: [
      'Cook 200g sushi rice (or jasmine rice). Rinse the rice 3-4 times in cold water until the water runs clear — this removes excess starch and stops the rice from being gluey. Place in a saucepan with 280ml cold water and a generous pinch of salt. Bring to the boil, then immediately reduce to the lowest possible heat and cover. Cook for 12 minutes without lifting the lid. Take off the heat and rest for 10 minutes, still covered.',
      'Make the teriyaki sauce: in a small saucepan, combine 4 tablespoons soy sauce, 3 tablespoons mirin, 2 tablespoons sake (or substitute with extra mirin), 2 tablespoons brown sugar, and a 2cm piece of grated ginger. Bring to a gentle simmer and cook for 4-5 minutes until reduced by a third and slightly syrupy.',
      'Pat the salmon fillets completely dry with kitchen paper. Season the skin side with a small pinch of salt only.',
      'Heat 1 tablespoon vegetable oil in a non-stick frying pan over medium-high heat. Place the salmon skin-side down and cook for 4-5 minutes without moving — the skin will crisp and release easily when ready.',
      'Flip the salmon. Cook the second side for 2 minutes for medium (still slightly translucent in the middle) or 3 minutes for well done.',
      'Pour the teriyaki sauce into the pan around the salmon. Tilt the pan and spoon the bubbling sauce over the top of each fillet repeatedly for 30 seconds — this gives the lacquered finish. Take off heat immediately.',
      'Meanwhile, prepare the toppings: thinly slice 2 spring onions, halve 1 ripe avocado and scoop into chunks, slice 1 cucumber into ribbons with a peeler, and grate a small carrot. Toast 1 tablespoon sesame seeds in a dry pan for 1-2 minutes until fragrant.',
      'Fluff the rice with a fork. Divide between two warmed bowls. Lay a salmon fillet on top of each. Arrange the avocado, cucumber, and carrot in groups around the salmon. Drizzle with the remaining sauce from the pan.',
      'Finish with toasted sesame seeds, spring onion greens, a small dollop of pickled ginger if you have it, and a sprinkle of furikake or shichimi togarashi if you have it.',
    ],
    ingredients: [
      { name: 'salmon fillet (skin on)', amount: 2, unit: '', aisle: 'fish' },
      { name: 'sushi or jasmine rice', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'soy sauce', amount: 4, unit: 'tbsp', aisle: 'pantry' },
      { name: 'mirin', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sake', amount: 2, unit: 'tbsp', aisle: 'drinks' },
      { name: 'soft brown sugar', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'fresh ginger', amount: 2, unit: 'cm piece', aisle: 'produce' },
      { name: 'avocado', amount: 1, unit: '', aisle: 'produce' },
      { name: 'cucumber', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'carrot', amount: 1, unit: 'small', aisle: 'produce' },
      { name: 'spring onion', amount: 2, unit: '', aisle: 'produce' },
      { name: 'sesame seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'chicken-caesar-proper',
    name: 'Proper Chicken Caesar Salad',
    cuisine: 'American',
    time: '25 min',
    servings: 2,
    mealType: 'lunch',
    tags: ['high-protein', 'quick'],
    makesLeftovers: false,
    notes: 'A real Caesar dressing with anchovies and raw egg yolk — no bottled stuff. The garlic croutons made fresh make all the difference.',
    steps: [
      'Take the chicken breasts out of the fridge 20 minutes before cooking. Butterfly them by slicing horizontally almost all the way through and opening like a book — this gives them a more even thickness so they cook through without drying out.',
      'Heat the oven to 200°C fan. Tear 2 thick slices of stale sourdough (or fresh, lightly dried in the oven) into rough 2cm chunks. Spread on a baking tray. Drizzle with 2 tablespoons olive oil, scatter 1 minced garlic clove, salt and pepper, and toss with your hands. Bake for 8-10 minutes, tossing halfway, until deep golden and crunchy. Set aside.',
      'Meanwhile, season the butterflied chicken with salt, pepper, and a pinch of garlic powder. Heat 1 tablespoon olive oil in a pan over medium-high heat. Cook the chicken for 3-4 minutes per side until deeply golden on the outside and just cooked through (65°C internal). Rest on a board for 5 minutes.',
      'For the dressing: in a small bowl, mash 4 anchovy fillets and 1 garlic clove together with the side of a knife until you have a paste. Tip into a bowl. Whisk in 1 egg yolk (use a fresh egg from a reputable source), 1 tablespoon Dijon mustard, juice of half a lemon, and 2 teaspoons Worcestershire sauce.',
      'Now make it into an emulsion. While whisking constantly, drizzle in 6 tablespoons extra virgin olive oil — start with the tiniest dribble, then increase. The dressing should thicken and become creamy.',
      'Finish the dressing by stirring in 30g finely grated Parmesan, a pinch of black pepper, and a small pinch of salt (taste first — anchovies and Parmesan are already salty). It should be thick enough to coat the back of a spoon.',
      'Trim the bases off 2 romaine lettuces. Separate the leaves, wash and dry thoroughly in a salad spinner — wet leaves dilute the dressing. Tear larger leaves into bite-sized pieces, leave smaller ones whole.',
      'In a large bowl, toss the lettuce with about three-quarters of the dressing — get under each leaf so it is evenly coated but not soggy. Add the warm croutons and toss again.',
      'Slice the rested chicken across the grain into thick strips.',
      'Pile the dressed salad onto plates. Top with the sliced chicken. Shave more Parmesan over the top with a vegetable peeler — generously. Crack black pepper, drizzle with any remaining dressing. Eat immediately.',
    ],
    ingredients: [
      { name: 'chicken breast', amount: 2, unit: '', aisle: 'meat' },
      { name: 'romaine lettuce', amount: 2, unit: '', aisle: 'produce' },
      { name: 'sourdough bread', amount: 2, unit: 'thick slices', aisle: 'bakery' },
      { name: 'anchovy fillets in oil', amount: 4, unit: '', aisle: 'pantry' },
      { name: 'garlic', amount: 2, unit: 'cloves', aisle: 'produce' },
      { name: 'egg yolk', amount: 1, unit: '', aisle: 'dairy' },
      { name: 'dijon mustard', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'lemon', amount: 0.5, unit: '', aisle: 'produce' },
      { name: 'worcestershire sauce', amount: 2, unit: 'tsp', aisle: 'pantry' },
      { name: 'extra virgin olive oil', amount: 8, unit: 'tbsp', aisle: 'pantry' },
      { name: 'parmesan, finely grated', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'parmesan, for shaving', amount: 30, unit: 'g', aisle: 'dairy' },
      { name: 'garlic powder', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'black pepper', amount: 1, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'greek-lemon-chicken-orzo',
    name: 'Greek Lemon Chicken with Orzo',
    cuisine: 'Greek',
    time: '50 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['high-protein', 'comfort', 'one-pot'],
    makesLeftovers: true,
    notes: 'A one-pan wonder where the orzo cooks IN the chicken juices — picks up all the flavour. Spinach goes in at the end so it stays vivid.',
    steps: [
      'Heat the oven to 180°C fan / 200°C conventional. Take 4 chicken thighs (skin on, bone in) out of the fridge.',
      'In a large bowl, mix 3 tablespoons olive oil, the juice and zest of 1 lemon, 4 minced garlic cloves, 2 teaspoons dried oregano, 1 teaspoon sweet paprika, salt and pepper. Whisk to combine. This is your marinade.',
      'Add the chicken thighs to the marinade and toss to coat thoroughly, getting under the skin. Marinate for 15 minutes at room temperature (or up to 4 hours in the fridge).',
      'Heat a large ovenproof pan or shallow casserole over medium-high heat with 1 tablespoon olive oil. Lift the chicken from the marinade (reserving any leftover marinade) and place skin-side down in the hot pan. Sear for 4-5 minutes without moving until the skin is deep golden and crisp.',
      'Flip the chicken. Cook the second side for 2 minutes only — it will finish cooking in the oven. Transfer the chicken to a plate.',
      'In the same pan, add 1 finely chopped onion. Sauté in the chicken fat over medium heat for 5-6 minutes until softening and just starting to colour.',
      'Add 200g orzo pasta and any leftover marinade. Toast the orzo for 2 minutes, stirring, to add a nutty depth.',
      'Pour in 500ml hot chicken stock, the juice of another half lemon, and a generous pinch of salt. Bring to a simmer.',
      'Nestle the chicken thighs back into the pan, skin-side up. The stock should come halfway up the chicken — the skin needs to stay above the liquid to stay crispy.',
      'Transfer to the oven for 20-25 minutes until the orzo has absorbed the liquid, the chicken is fully cooked (75°C internal), and the skin is crispy again.',
      'Take the pan out. Remove the chicken to a plate. Stir 100g baby spinach and 50g crumbled feta into the orzo — the residual heat will wilt the spinach in 30 seconds. Taste and adjust seasoning.',
      'Place the chicken back on top of the orzo. Scatter with chopped dill, more feta, lemon zest, and a drizzle of olive oil. Serve from the pan at the table.',
    ],
    ingredients: [
      { name: 'chicken thigh (skin on, bone in)', amount: 4, unit: '', aisle: 'meat' },
      { name: 'orzo pasta', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'onion', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic', amount: 4, unit: 'cloves', aisle: 'produce' },
      { name: 'lemon', amount: 2, unit: '', aisle: 'produce' },
      { name: 'dried oregano', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'sweet paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'chicken stock', amount: 500, unit: 'ml', aisle: 'pantry' },
      { name: 'baby spinach', amount: 100, unit: 'g', aisle: 'produce' },
      { name: 'feta cheese', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'fresh dill', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'olive oil', amount: 4, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'beef-bibimbap',
    name: 'Beef Bibimbap',
    cuisine: 'Korean',
    time: '35 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['high-protein', 'high-iron'],
    makesLeftovers: false,
    notes: 'The fried egg yolk that mixes through the rice is the soul of bibimbap. Get the rice slightly crispy on the bottom of the pan — Korean dolsot style.',
    steps: [
      'Marinate the beef: slice 300g sirloin or rump steak into thin strips against the grain. In a bowl, mix 3 tablespoons soy sauce, 1 tablespoon sesame oil, 1 tablespoon brown sugar, 1 tablespoon mirin, 2 minced garlic cloves, and 1 teaspoon grated ginger. Add the beef and turn to coat. Leave for 15 minutes.',
      'Cook 200g short-grain rice (rinsed first) according to packet instructions — usually 280ml water, simmer 12 minutes covered, rest 10 minutes covered.',
      'Prepare each vegetable separately — this is essential for the look and texture, but each takes only 1-2 minutes.',
      'For the spinach: blanch 200g spinach in salted boiling water for 30 seconds. Drain, refresh in cold water, and squeeze dry. Season with 1 teaspoon sesame oil, a pinch of salt, and 1 minced garlic clove.',
      'For the bean sprouts: blanch 150g mung bean sprouts in salted boiling water for 90 seconds. Drain. Season with 1 teaspoon sesame oil, a pinch of salt, and 1 chopped spring onion.',
      'For the carrots: julienne 1 carrot. Heat 1 teaspoon vegetable oil in a pan, stir-fry for 2 minutes until softening but still bright. Season with a pinch of salt.',
      'For the mushrooms: slice 200g shiitake mushrooms. Heat 1 teaspoon sesame oil and 1 teaspoon vegetable oil in a pan. Stir-fry mushrooms for 3-4 minutes with 1 tablespoon soy sauce until deeply golden.',
      'For the courgette: half-moon slice 1 small courgette. Stir-fry in 1 teaspoon oil for 2 minutes until just tender. Salt lightly.',
      'Now cook the beef. Heat 1 tablespoon vegetable oil in a wide pan over high heat. Add the beef in a single layer (do it in two batches if needed). Stir-fry for 2-3 minutes until the beef is dark and the marinade has reduced to a sticky glaze.',
      'Fry 2 eggs sunny-side up in a non-stick pan with a little oil — the whites should be set but yolks completely runny. Set aside.',
      'For dolsot-style crispy rice: heat 1 tablespoon sesame oil in a wide heavy-based pan over medium heat. Press the cooked rice evenly into the pan and leave undisturbed for 3-4 minutes until you can hear it crackling and the bottom is golden and crisp. (Skip this step if pressed for time — just use the rice from the pot.)',
      'Arrange: divide the rice between two warmed bowls. Place piles of each component around the rice in arcs of colour — green spinach, white bean sprouts, orange carrots, dark mushrooms, courgette. Pile the beef in the centre. Top with the fried egg.',
      'Serve immediately with gochujang sauce (mix 2 tablespoons gochujang, 1 teaspoon sugar, 1 teaspoon sesame oil, 1 teaspoon water) on the side. Scatter sesame seeds and sliced spring onion. At the table, break the egg yolk and stir EVERYTHING together vigorously with gochujang to taste — that is how bibimbap is eaten.',
    ],
    ingredients: [
      { name: 'sirloin or rump steak', amount: 300, unit: 'g', aisle: 'meat' },
      { name: 'short-grain rice', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'baby spinach', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'mung bean sprouts', amount: 150, unit: 'g', aisle: 'produce' },
      { name: 'carrot', amount: 1, unit: '', aisle: 'produce' },
      { name: 'shiitake mushroom', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'courgette', amount: 1, unit: 'small', aisle: 'produce' },
      { name: 'egg', amount: 2, unit: '', aisle: 'dairy' },
      { name: 'garlic', amount: 3, unit: 'cloves', aisle: 'produce' },
      { name: 'fresh ginger', amount: 1, unit: 'tsp grated', aisle: 'produce' },
      { name: 'soy sauce', amount: 4, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 4, unit: 'tsp', aisle: 'pantry' },
      { name: 'brown sugar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'mirin', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'gochujang (korean chili paste)', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'spring onion', amount: 2, unit: '', aisle: 'produce' },
      { name: 'sesame seeds', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
    ],
  },
  {
    id: 'moroccan-lamb-tagine',
    name: 'Moroccan Lamb & Apricot Tagine',
    cuisine: 'Moroccan',
    time: '2 hr 30 min',
    servings: 4,
    mealType: 'dinner',
    tags: ['comfort', 'meal-prep', 'freezer-friendly', 'high-protein', 'high-iron'],
    makesLeftovers: true,
    notes: 'Long, slow cooking transforms cheap cuts into spoon-tender meat. Sweet apricots and honey balance the spice. Gets better the next day.',
    steps: [
      'Heat the oven to 160°C fan / 180°C conventional. Cut 800g lamb shoulder into 4cm chunks (or buy it pre-cut). Pat the lamb completely dry with kitchen paper — wet meat will not brown.',
      'Season the lamb heavily with salt and pepper. Heat 2 tablespoons olive oil in a large heavy casserole over high heat until shimmering.',
      'Brown the lamb in 2-3 batches — do not crowd the pan or it will steam instead of sear. Each batch needs 4-5 minutes until deep mahogany on at least two sides. Transfer to a plate. Do not skip this step — the brown crust is your flavour foundation.',
      'Reduce heat to medium. Add 2 chopped onions to the pan. Cook for 8-10 minutes until soft and starting to caramelise, scraping up the dark sticky bits from the bottom.',
      'Add 4 minced garlic cloves and 3cm grated ginger. Cook 1 minute until fragrant.',
      'Add the spice mix: 2 teaspoons ground cumin, 2 teaspoons ground coriander, 1 teaspoon ground cinnamon, 1 teaspoon ground ginger, 1 teaspoon sweet paprika, 1/2 teaspoon ground turmeric, 1/2 teaspoon cayenne, and a pinch of saffron threads (if using). Cook for 1 minute, stirring constantly, until the spices smell intensely aromatic and start to stick to the pan.',
      'Return the lamb to the pan with any juices. Add 200g chopped tinned tomatoes, 600ml hot lamb or chicken stock, 2 tablespoons honey, and 1 cinnamon stick. Bring to a simmer.',
      'Cover with a tight-fitting lid. Transfer to the oven and braise for 1 hour 30 minutes. Test the meat — it should pull apart with light pressure from a fork.',
      'Add 150g dried apricots (whole, no need to chop) and a 400g tin of drained chickpeas. Stir, cover, and return to the oven for another 30 minutes.',
      'Meanwhile, prepare the couscous: place 200g couscous in a bowl, pour over 250ml boiling stock or water and 1 tablespoon olive oil. Cover with a plate and leave for 10 minutes. Fluff with a fork. Stir in chopped parsley and toasted flaked almonds.',
      'When the tagine is done, the sauce should be glossy and the meat should fall apart at a glance. If it is too thin, simmer uncovered on the hob for 10 minutes to reduce. Taste — it might need more honey, more lemon, or salt.',
      'Serve over the couscous, topped with a generous handful of chopped coriander, mint, toasted flaked almonds, and a dollop of cool greek yogurt to cut the richness. Wedge of lemon on the side.',
    ],
    ingredients: [
      { name: 'lamb shoulder', amount: 800, unit: 'g', aisle: 'meat' },
      { name: 'onion', amount: 2, unit: '', aisle: 'produce' },
      { name: 'garlic', amount: 4, unit: 'cloves', aisle: 'produce' },
      { name: 'fresh ginger', amount: 3, unit: 'cm piece', aisle: 'produce' },
      { name: 'tinned tomatoes', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'lamb or chicken stock', amount: 600, unit: 'ml', aisle: 'pantry' },
      { name: 'dried apricots', amount: 150, unit: 'g', aisle: 'pantry' },
      { name: 'tinned chickpeas, drained', amount: 240, unit: 'g', aisle: 'pantry' },
      { name: 'honey', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'cinnamon stick', amount: 1, unit: '', aisle: 'spices' },
      { name: 'ground cumin', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'ground coriander', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'ground cinnamon', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground ginger', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'sweet paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground turmeric', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'cayenne pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'saffron threads', amount: 1, unit: 'pinch', aisle: 'spices' },
      { name: 'couscous', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'flaked almonds', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'fresh coriander', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'fresh mint', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'greek yogurt', amount: 200, unit: 'g', aisle: 'dairy' },
      { name: 'olive oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'lemon', amount: 1, unit: '', aisle: 'produce' },
    ],
  },
  {
    id: 'pad-see-ew',
    name: 'Pad See Ew (Thai Stir-Fried Noodles)',
    cuisine: 'Thai',
    time: '25 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['quick', 'comfort', 'high-protein'],
    makesLeftovers: false,
    notes: 'The smoky char on the noodles is called wok hei — the breath of the wok. You need very high heat and to leave the noodles alone for the first minute.',
    steps: [
      'Soak 200g flat rice noodles (wide, sen yai if available) in just-boiled water for 8-10 minutes until pliable but still slightly firm — they will finish cooking in the wok. Drain and rinse under cold water to stop the cooking. Toss with 1 teaspoon vegetable oil to stop them sticking.',
      'Slice 250g chicken breast into thin strips against the grain. Marinate with 1 tablespoon soy sauce and 1 teaspoon sesame oil for 5 minutes.',
      'Make the sauce in a small bowl: combine 3 tablespoons dark soy sauce, 2 tablespoons regular soy sauce, 1 tablespoon oyster sauce, 1 tablespoon fish sauce, and 1 tablespoon palm sugar (or brown sugar). Whisk until the sugar dissolves.',
      'Prepare everything before you start cooking — pad see ew goes from start to finish in 5 minutes and there is no time to chop midway. Slice 4 garlic cloves, cut 300g Chinese broccoli (gai lan) — or use tenderstem broccoli — into 4cm pieces, separating stems from leaves, and crack 2 eggs into a small bowl.',
      'Heat your largest pan or wok over the highest possible heat. When you cannot hold your hand above it, add 2 tablespoons vegetable oil. The oil should shimmer instantly and smoke slightly.',
      'Add the garlic. Stir-fry for just 10 seconds until aromatic but not browned.',
      'Add the chicken. Stir-fry for 90 seconds until the outside is golden and the meat is just cooked through. Push the chicken to one side of the pan.',
      'Pour the eggs into the cleared space. Let them set for 30 seconds, then scramble them roughly. Once almost set, fold them into the chicken.',
      'Add the broccoli stems. Stir-fry for 60 seconds. Then add the leaves and stir-fry another 30 seconds.',
      'Add the drained noodles. Drizzle the sauce over the noodles, NOT the other ingredients — this is crucial. Now leave it for 60 seconds without stirring — this is when the wok hei char develops on the noodles.',
      'Finally, toss EVERYTHING together with high lift-and-fold motions for 90 seconds until the noodles are coated in the dark glossy sauce and slightly charred in places. The noodles should be tender but still have some bite.',
      'Plate immediately. Crack white pepper over the top, dust with crushed chili flakes for heat, and serve with a wedge of lime. The classic Thai accompaniment is a small dish of fish sauce with sliced bird eye chilies in it, for diners to add at the table.',
    ],
    ingredients: [
      { name: 'flat rice noodles (sen yai)', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'chicken breast', amount: 250, unit: 'g', aisle: 'meat' },
      { name: 'chinese broccoli (gai lan)', amount: 300, unit: 'g', aisle: 'produce' },
      { name: 'garlic', amount: 4, unit: 'cloves', aisle: 'produce' },
      { name: 'egg', amount: 2, unit: '', aisle: 'dairy' },
      { name: 'dark soy sauce', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'soy sauce', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'oyster sauce', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'fish sauce', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'palm sugar', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'vegetable oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'white pepper', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'chili flakes', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'lime', amount: 1, unit: '', aisle: 'produce' },
    ],
  },
  {
    id: 'miso-glazed-cod',
    name: 'Miso-Glazed Cod with Sesame Greens',
    cuisine: 'Japanese',
    time: '20 min + marinate',
    servings: 2,
    mealType: 'dinner',
    tags: ['high-protein', 'weeknight', 'low-carb'],
    makesLeftovers: false,
    notes: 'Marinate the cod overnight if you can — the miso transforms the flesh into something buttery and savoury. Inspired by the famous Nobu black cod recipe.',
    steps: [
      'Mix the marinade: in a small saucepan, combine 4 tablespoons white miso, 3 tablespoons mirin, 2 tablespoons sake (or extra mirin), and 2 tablespoons brown sugar. Bring to a simmer over medium heat, stirring constantly. Cook for 2-3 minutes until smooth and glossy. Cool completely.',
      'Pat the cod fillets dry. Smear the cooled marinade generously over both sides of each fillet. Place in a container, cover, and refrigerate. Marinate for at least 1 hour, ideally overnight or up to 2 days.',
      'When ready to cook, heat the oven to 220°C fan with the grill ready to use. Take the cod out of the fridge 20 minutes before cooking to take the chill off.',
      'Wipe most of the marinade off the cod with kitchen paper — a thin layer is fine, but too much will burn. Place on a baking tray lined with parchment.',
      'Cook the cod under the grill on the top shelf — close enough that you can keep an eye on it. Grill for 5-6 minutes until the top is deeply caramelised and just starting to char in spots. The fish should flake when tested with a fork.',
      'Meanwhile, cook the rice — 200g jasmine or short-grain rice with 250ml water, simmer covered 12 minutes, rest 10 minutes.',
      'For the greens: bring a pot of salted water to a boil. Blanch 200g tenderstem broccoli for 3 minutes, then drain. Heat 1 tablespoon sesame oil in a wide pan over medium-high heat. Add 2 sliced garlic cloves and a 1cm piece of grated ginger. Cook for 30 seconds, then add the broccoli, 1 tablespoon soy sauce, and 1 teaspoon toasted sesame seeds. Toss to coat for 1 minute.',
      'Plate up: a mound of rice in each bowl. The cod laid on top, finishing it with a light dusting of shichimi togarashi (Japanese seven-spice) if you have it. The sesame broccoli alongside. Scatter sliced spring onions and an extra sprinkle of sesame seeds. A wedge of lime on the side.',
    ],
    ingredients: [
      { name: 'cod fillet (or black cod / sablefish)', amount: 2, unit: '', aisle: 'fish' },
      { name: 'white miso paste', amount: 4, unit: 'tbsp', aisle: 'pantry' },
      { name: 'mirin', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sake', amount: 2, unit: 'tbsp', aisle: 'drinks' },
      { name: 'brown sugar', amount: 2, unit: 'tbsp', aisle: 'pantry' },
      { name: 'jasmine rice', amount: 200, unit: 'g', aisle: 'pantry' },
      { name: 'tenderstem broccoli', amount: 200, unit: 'g', aisle: 'produce' },
      { name: 'garlic', amount: 2, unit: 'cloves', aisle: 'produce' },
      { name: 'fresh ginger', amount: 1, unit: 'cm piece', aisle: 'produce' },
      { name: 'soy sauce', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame oil', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sesame seeds', amount: 2, unit: 'tsp', aisle: 'pantry' },
      { name: 'spring onion', amount: 2, unit: '', aisle: 'produce' },
      { name: 'lime', amount: 1, unit: '', aisle: 'produce' },
      { name: 'shichimi togarashi (optional)', amount: 0.5, unit: 'tsp', aisle: 'spices' },
    ],
  },
  {
    id: 'shakshuka-feta',
    name: 'Shakshuka with Feta & Crusty Bread',
    cuisine: 'North African',
    time: '30 min',
    servings: 2,
    mealType: 'dinner',
    tags: ['veggie', 'one-pot', 'high-protein', 'quick'],
    makesLeftovers: false,
    notes: 'A weekend favourite — eggs poached in a spiced tomato pepper sauce. Bread for dipping is mandatory. Equally good for breakfast.',
    steps: [
      'Heat 2 tablespoons olive oil in a wide, shallow pan (one with a lid) over medium heat. Add 1 finely chopped onion and 1 thinly sliced red bell pepper. Cook for 8-10 minutes, stirring occasionally, until soft and starting to caramelise at the edges. Do not rush this — sweet onions are the foundation.',
      'Add 4 minced garlic cloves and cook 1 minute until fragrant. Add 2 teaspoons ground cumin, 2 teaspoons sweet paprika, 1 teaspoon smoked paprika, 1/2 teaspoon ground caraway (if you have it), and 1/4 teaspoon cayenne (more if you like heat). Cook for 30 seconds, stirring constantly, until the spices smell intensely fragrant.',
      'Tip in 800g tinned chopped tomatoes, 1 tablespoon tomato purée, 1 teaspoon sugar (balances the acidity), and a good pinch of salt. Stir well.',
      'Bring to a simmer and cook uncovered for 12-15 minutes, stirring occasionally. The sauce should reduce, thicken, and turn a deeper red colour. Taste — it should be punchy and well seasoned. Adjust with more salt or chili if needed.',
      'Use the back of a wooden spoon to create 4 small wells in the sauce. Crack 1 egg into each well — do this carefully so the yolks stay intact.',
      'Cover the pan with a lid (or foil if you do not have one). Reduce heat to low. Cook for 5-7 minutes for runny yolks, 8-10 minutes for set yolks. Do not overcook — set whites with runny yolks is the goal.',
      'While the eggs cook, slice 2 thick slices of sourdough or ciabatta and toast (or pan-fry in olive oil for added richness).',
      'Once the eggs are set to your liking, scatter 100g crumbled feta over the top, then add a generous handful of chopped flat-leaf parsley and coriander. A drizzle of good olive oil. A pinch of za atar or chili flakes if you like.',
      'Serve straight from the pan at the table with the toast on the side for dipping into the runny yolks and mopping up the sauce. A bowl of yogurt to dollop over each portion is the traditional finish.',
    ],
    ingredients: [
      { name: 'egg', amount: 4, unit: '', aisle: 'dairy' },
      { name: 'tinned chopped tomatoes', amount: 800, unit: 'g', aisle: 'pantry' },
      { name: 'red bell pepper', amount: 1, unit: '', aisle: 'produce' },
      { name: 'onion', amount: 1, unit: '', aisle: 'produce' },
      { name: 'garlic', amount: 4, unit: 'cloves', aisle: 'produce' },
      { name: 'feta cheese', amount: 100, unit: 'g', aisle: 'dairy' },
      { name: 'sourdough or ciabatta', amount: 4, unit: 'thick slices', aisle: 'bakery' },
      { name: 'tomato purée', amount: 1, unit: 'tbsp', aisle: 'pantry' },
      { name: 'sugar', amount: 1, unit: 'tsp', aisle: 'pantry' },
      { name: 'ground cumin', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'sweet paprika', amount: 2, unit: 'tsp', aisle: 'spices' },
      { name: 'smoked paprika', amount: 1, unit: 'tsp', aisle: 'spices' },
      { name: 'ground caraway', amount: 0.5, unit: 'tsp', aisle: 'spices' },
      { name: 'cayenne pepper', amount: 0.25, unit: 'tsp', aisle: 'spices' },
      { name: 'olive oil', amount: 3, unit: 'tbsp', aisle: 'pantry' },
      { name: 'fresh parsley', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'fresh coriander', amount: 1, unit: 'small bunch', aisle: 'produce' },
      { name: 'greek yogurt', amount: 150, unit: 'g', aisle: 'dairy' },
    ],
  },
];

// ============================================================
// DEFAULT STATE
// ============================================================
const DEFAULT_STATE = {
  recipes: SEED_RECIPES,
  pantry: [],
  week: Object.fromEntries(DAYS.map(d => [d, emptyDaySlots()])),
  favourites: [],
  shoppingChecked: [],
  seedSeen: SEED_RECIPES.map(r => r.id),
  aisleOrder: AISLES.map(a => a.id),
  customShoppingItems: [],
  defaultServings: 2,
  theme: 'auto',
  templates: [],      // [{id, name, week, createdAt}]
  recurring: [],      // [{id, day, slot, recipeId, weeksRemaining}]
  pantryQty: {},      // { 'olive oil': { amount: 500, unit: 'ml' } } — quantity-aware pantry
  dismissedDiscovery: [], // recipeIds the user has swiped left on
};

// ============================================================
// UTILITIES
// ============================================================
function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function normalizeName(name) {
  return (name || '').toLowerCase().trim();
}

// Stronger ingredient matching: strips modifiers, normalises plurals,
// and maps common synonyms so "garlic", "garlic clove", "garlic cloves",
// "minced garlic" all resolve to the same canonical name.
const PLURAL_MAP = {
  eggs: 'egg', tomatoes: 'tomato', potatoes: 'potato', onions: 'onion',
  lemons: 'lemon', limes: 'lime', oranges: 'orange', apples: 'apple',
  bananas: 'banana', carrots: 'carrot', mushrooms: 'mushroom',
  shallots: 'shallot', cucumbers: 'cucumber', avocados: 'avocado',
  peaches: 'peach', pears: 'pear', plums: 'plum', berries: 'berry',
  strawberries: 'strawberry', blueberries: 'blueberry', raspberries: 'raspberry',
  cherries: 'cherry', grapes: 'grape', figs: 'fig', dates: 'date',
  peppers: 'pepper', chillies: 'chili', chilies: 'chili', chillis: 'chili',
  jalapeños: 'jalapeño', jalapenos: 'jalapeño',
  beans: 'bean', lentils: 'lentil', chickpeas: 'chickpea',
  herbs: 'herb', leaves: 'leaf', stalks: 'stalk',
  cloves: 'clove', sprigs: 'sprig',
};

const SYNONYM_MAP = {
  'garlic clove': 'garlic', 'garlic cloves': 'garlic',
  'clove garlic': 'garlic', 'cloves garlic': 'garlic',
  'clove of garlic': 'garlic', 'cloves of garlic': 'garlic',
  'spring onion': 'spring onion', 'scallion': 'spring onion', 'scallions': 'spring onion', 'green onion': 'spring onion',
  'coriander': 'coriander', 'cilantro': 'coriander',
  'aubergine': 'aubergine', 'eggplant': 'aubergine',
  'courgette': 'courgette', 'zucchini': 'courgette',
  'rocket': 'rocket', 'arugula': 'rocket',
  'plain flour': 'plain flour', 'all-purpose flour': 'plain flour', 'all purpose flour': 'plain flour',
  'caster sugar': 'caster sugar', 'superfine sugar': 'caster sugar',
  'icing sugar': 'icing sugar', 'powdered sugar': 'icing sugar', 'confectioners sugar': 'icing sugar',
  'double cream': 'double cream', 'heavy cream': 'double cream',
  'single cream': 'single cream', 'light cream': 'single cream',
  'soft cheese': 'cream cheese', 'cream cheese': 'cream cheese',
  'rapeseed oil': 'rapeseed oil', 'canola oil': 'rapeseed oil',
  'tinned tomatoes': 'tinned tomatoes', 'canned tomatoes': 'tinned tomatoes', 'chopped tomatoes': 'tinned tomatoes',
  'cherry tomato': 'cherry tomato', 'cherry tomatoes': 'cherry tomato',
  'spring greens': 'spring greens', 'collard greens': 'spring greens',
};

const MODIFIERS = [
  'fresh', 'large', 'medium', 'small', 'ripe', 'free-range', 'free range', 'organic',
  'extra virgin', 'extra-virgin', 'finely', 'roughly', 'thinly', 'thickly',
  'chopped', 'sliced', 'minced', 'diced', 'grated', 'crushed', 'peeled', 'whole',
  'cubed', 'shredded', 'beaten', 'mashed', 'cooked', 'raw',
  'soft', 'hard', 'cold', 'warm', 'hot', 'room temperature', 'room-temperature',
  'unsalted', 'salted', 'low-sodium', 'low sodium',
  'plain', 'self-raising', 'self raising', 'self-rising',
  'good-quality', 'good quality', 'best-quality', 'best quality',
  'optional', 'to taste', 'to serve', 'for serving', 'for garnish',
  'a pinch of', 'pinch of', 'splash of', 'drizzle of',
];

function canonicalIngredientName(name) {
  if (!name) return '';
  let n = name.toLowerCase().trim();
  // Strip parentheticals: "(about 200g)" etc
  n = n.replace(/\([^)]*\)/g, '').trim();
  // Strip leading numbers (in case amount got mashed into name)
  n = n.replace(/^\d+\s*/, '');
  // Strip modifier phrases
  for (const m of MODIFIERS) {
    n = n.replace(new RegExp(`\\b${m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), ' ');
  }
  // Clean punctuation, collapse spaces
  n = n.replace(/[,.;]/g, ' ').replace(/\s+/g, ' ').trim();
  // Check synonym map FIRST (multi-word entries)
  if (SYNONYM_MAP[n]) return SYNONYM_MAP[n];
  // Plural map
  if (PLURAL_MAP[n]) return PLURAL_MAP[n];
  // Try last word (e.g. "garlic clove" → "clove" wouldn't help, but "garlic cloves" → strip plural)
  const lastWord = n.split(' ').pop();
  if (PLURAL_MAP[lastWord]) {
    const replaced = n.replace(new RegExp(lastWord + '$'), PLURAL_MAP[lastWord]);
    if (SYNONYM_MAP[replaced]) return SYNONYM_MAP[replaced];
    return replaced;
  }
  return n;
}

const INGREDIENT_EMOJI = [
  [/lettuce|spinach|kale|greens|salad|cabbage/, '🥬'],
  [/onion|shallot/, '🧅'],
  [/garlic/, '🧄'],
  [/lemon|lime/, '🍋'],
  [/salmon|fish|cod|haddock|tuna|prawn|shrimp/, '🐟'],
  [/sausage|chorizo|bacon|pancetta/, '🌭'],
  [/beef|steak|mince|lamb|pork|chicken|turkey|meat/, '🥩'],
  [/cheese|feta|parmesan|mozzarella|halloumi/, '🧀'],
  [/milk|cream|yogurt|yoghurt/, '🥛'],
  [/butter/, '🧈'],
  [/bread|bagel|bun|loaf|sourdough|baguette/, '🍞'],
  [/tin|tinned|canned|can of/, '🥫'],
  [/bean|lentil|chickpea/, '🫘'],
  [/rice|couscous|quinoa|pasta|noodle/, '🍝'],
  [/jam|honey|sauce|paste|oil|vinegar/, '🫙'],
  [/toilet paper|kitchen roll|tissue|soap|detergent|cleaning|washing/, '🧼'],
];
function getIngredientEmoji(name) {
  const n = (name || '').toLowerCase();
  for (const [re, emoji] of INGREDIENT_EMOJI) if (re.test(n)) return emoji;
  return '🛒';
}

function formatNum(n) {
  if (n === 0) return '0';
  const rounded = Math.round(n * 100) / 100;
  if (rounded < 0.1) return rounded.toFixed(2);
  if (rounded % 1 === 0) return rounded.toString();
  return rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

function formatAmount(amount, unit) {
  const num = formatNum(amount);
  return unit ? `${num} ${unit}` : num;
}

function getDateLabel() {
  return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

// Compact household taste profile from cook history, injected into AI prompts.
// Aggregate/household-level only — the app has no per-person identity.
function buildTasteProfile(recipes) {
  const rated = [];
  recipes.forEach(r => {
    const log = r.cookLog || [];
    if (!log.length) return;
    const avg = log.reduce((s, e) => s + (e.rating || 0), 0) / log.length;
    const lastDate = log[0]?.date || '';
    const badNote = log.find(e => e.note && e.rating <= 3)?.note;
    rated.push({ name: r.name, avg, lastDate, badNote });
  });
  if (!rated.length) return '';
  rated.sort((a, b) => new Date(b.lastDate) - new Date(a.lastDate));
  const liked = rated.filter(r => r.avg >= 4).map(r => r.name);
  const avoid = rated
    .filter(r => r.avg <= 2.5 || r.badNote)
    .map(r => r.badNote ? `${r.name} (noted: "${r.badNote.slice(0, 60)}")` : r.name);
  const parts = [];
  if (liked.length) parts.push(`Liked (rated highly): ${liked.join(', ')}`);
  if (avoid.length) parts.push(`Avoid or adjust: ${avoid.join('; ')}`);
  return parts.join('\n').slice(0, 600);
}

// Wraps a taste profile with the instruction line, or returns '' when empty —
// so call sites can splice `${tasteBlock(recipes)}` straight into prompts.
function tasteBlock(recipes) {
  const profile = buildTasteProfile(recipes);
  if (!profile) return '';
  return `\n\nHousehold taste profile (based on their cook-history ratings):\n${profile}\nRespect this profile — do not re-suggest an "avoid" item unless applying the noted fix.\n`;
}

// Native share with clipboard fallback. Returns 'shared' | 'copied' | 'failed'.
async function shareText(title, text) {
  if (navigator.share) {
    try { await navigator.share({ title, text }); return 'shared'; }
    catch (_) { return 'shared'; } // user cancelling the sheet is fine
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; }
  catch (_) { return 'failed'; }
}

function aggregateShoppingList(week, recipes, pantry) {
  const map = new Map(); // key = canon|unit
  Object.values(week).forEach(daySlots => {
    if (!daySlots) return;
    Object.values(daySlots).forEach(slot => {
      if (!slot || slot.isLeftover || slot.isSkipped) return;
      const recipe = recipes.find(r => r.id === slot.recipeId);
      if (!recipe) return;
      const factor = (slot.servings || recipe.servings) / recipe.servings;
      recipe.ingredients.forEach(ing => {
        const canon = canonicalIngredientName(ing.name);
        const normUnit = (ing.unit || '').toLowerCase().trim();
        const key = `${canon}|${normUnit}`;
        const existing = map.get(key);
        const scaled = ing.amount * factor;
        if (existing) {
          existing.amount += scaled;
          if (!existing.recipes.includes(recipe.name)) existing.recipes.push(recipe.name);
        } else {
          map.set(key, {
            key,
            canon,
            name: canon, // use canonical for display so "garlic clove" + "garlic" merge visually
            unit: ing.unit,
            amount: scaled,
            aisle: ing.aisle || 'other',
            recipes: [recipe.name],
          });
        }
      });
    });
  });

  // Filter out pantry items (canonical match)
  const pantrySet = new Set(pantry.map(p => canonicalIngredientName(p)));
  const filtered = [...map.values()].filter(i => !pantrySet.has(i.canon));

  // Group entries with the same canonical name (different units stay separate items
  // but render together). E.g., "garlic | clove" + "garlic | head" → one group, two rows.
  const groupedByCanon = new Map();
  for (const item of filtered) {
    if (!groupedByCanon.has(item.canon)) {
      groupedByCanon.set(item.canon, { canon: item.canon, name: item.canon, aisle: item.aisle, units: [] });
    }
    groupedByCanon.get(item.canon).units.push(item);
  }

  // Group by aisle
  const byAisle = {};
  for (const group of groupedByCanon.values()) {
    if (!byAisle[group.aisle]) byAisle[group.aisle] = [];
    byAisle[group.aisle].push(group);
  }
  Object.values(byAisle).forEach(arr => arr.sort((a, b) => a.canon.localeCompare(b.canon)));
  return byAisle;
}

function allIngredientNames(recipes) {
  const set = new Set();
  recipes.forEach(r => r.ingredients.forEach(i => set.add(i.name)));
  return [...set].sort();
}

// Detect time mentions in a step and return timer objects
function findTimers(text) {
  const timers = [];
  const seen = new Set();
  const patterns = [
    { re: /(\d+)\s*h(?:our)?s?\s*(?:and\s*)?(\d+)\s*m(?:in(?:ute)?s?)/gi, fn: m => parseInt(m[1]) * 3600 + parseInt(m[2]) * 60 },
    { re: /(\d+(?:\.\d+)?)\s*h(?:our)?s?(?!\s*(?:and\s*)?\d)/gi, fn: m => Math.round(parseFloat(m[1]) * 3600) },
    { re: /(\d+)\s*m(?:in(?:ute)?s?)(?!\s*\d)/gi, fn: m => parseInt(m[1]) * 60 },
    { re: /(\d+)\s*s(?:ec(?:ond)?s?)/gi, fn: m => parseInt(m[1]) },
  ];
  for (const { re, fn } of patterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      if (!seen.has(m.index)) {
        const secs = fn(m);
        if (secs >= 10) { timers.push({ label: m[0].trim(), seconds: secs }); seen.add(m.index); }
      }
    }
  }
  return timers;
}

// Split step text into plain-text and tappable ingredient spans
function parseStepIngredients(text, ingredients) {
  if (!ingredients?.length || !text) return [{ text, ing: null }];
  const sorted = [...ingredients].sort((a, b) => b.name.length - a.name.length);
  const pattern = sorted.map(i => i.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const regex = new RegExp(`(${pattern})`, 'gi');
  return text.split(regex).filter(Boolean).map(part => {
    const ing = ingredients.find(i => i.name.toLowerCase() === part.toLowerCase());
    return { text: part, ing: ing || null };
  });
}

// Ensure every recipe has all current fields (handles old stored data gracefully)
function applyRecipeDefaults(r) {
  return { photo: null, mealType: 'dinner', makesLeftovers: false, steps: [], cookLog: [], ...r };
}

// Migrate older week data (single slot per day) to multi-slot structure
function migrateWeek(week) {
  const result = {};
  DAYS.forEach(day => {
    const stored = week?.[day];
    if (!stored) {
      result[day] = emptyDaySlots();
    } else if (stored.breakfast !== undefined || stored.lunch !== undefined || stored.dinner !== undefined || stored.snack !== undefined) {
      // already new format — ensure all slots exist
      result[day] = { ...emptyDaySlots(), ...stored };
    } else {
      // legacy: a single recipe slot or leftover. Move it to dinner.
      result[day] = { ...emptyDaySlots(), dinner: stored };
    }
  });
  return result;
}

// Merge any new seed recipes into stored data without overwriting edits or resurrecting deletions
function mergeSeedRecipes(stored) {
  const seedSeen = new Set(stored.seedSeen || []);
  const existingIds = new Set((stored.recipes || []).map(r => r.id));
  const newSeeds = SEED_RECIPES.filter(s => !seedSeen.has(s.id) && !existingIds.has(s.id));
  return {
    ...DEFAULT_STATE,
    ...stored,
    recipes: [...(stored.recipes || []), ...newSeeds].map(applyRecipeDefaults),
    week: migrateWeek(stored.week),
    seedSeen: [...new Set([...(stored.seedSeen || []), ...SEED_RECIPES.map(s => s.id)])],
  };
}

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('today');
  const [recipeTab, setRecipeTab] = useState('all'); // all | breakfast | lunch-dinner | snack
  const [openRecipeId, setOpenRecipeId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [importing, setImporting] = useState(false);
  const [cookModeRecipe, setCookModeRecipe] = useState(null);
  const [search, setSearch] = useState('');
  const [activeFilters, setActiveFilters] = useState({ tags: [], favs: false, mealType: 'all' });
  const [filterOpen, setFilterOpen] = useState(false);
  const [shuffleMenuOpen, setShuffleMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cookTonightOpen, setCookTonightOpen] = useState(false);
  const [inventOpen, setInventOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [cookHistoryOpen, setCookHistoryOpen] = useState(false);
  const [fridgeOpen, setFridgeOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [updateAvailable, setUpdateAvailable] = useState(null);
  const [diagnostics, setDiagnostics] = useState({
    realtimeStatus: 'connecting',  // connecting | subscribed | error | timeout | closed
    lastSaveOk: null,    // Date | null
    lastSaveError: null, // string | null
    lastLoadOk: null,
    lastLoadError: null,
    pollCount: 0,
    saveCount: 0,
    incomingCount: 0,
  });
  const lastSavedAt = useRef(null);
  const localChangePending = useRef(false);
  const saveAttempts = useRef(0);

  // App-icon badge for unseen partner changes. Count is strictly per-device
  // (a ref + the Badging API) — never written to the shared row, which would
  // echo through the other phone's realtime handler and churn updated_at.
  const unseenCount = useRef(0);
  const bumpBadge = () => {
    if (document.visibilityState !== 'hidden') return;
    unseenCount.current += 1;
    try { navigator.setAppBadge?.(unseenCount.current)?.catch?.(() => {}); } catch (_) {}
  };
  const clearBadge = () => {
    unseenCount.current = 0;
    try { navigator.clearAppBadge?.()?.catch?.(() => {}); } catch (_) {}
  };

  // ── Load ──────────────────────────────────────────────────
  // Apply current theme to document root.
  useEffect(() => {
    if (!data) return;
    const validIds = THEMES.map(t => t.id);
    const theme = validIds.includes(data.theme) ? data.theme : 'auto';
    if (theme === 'auto') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [data?.theme]);

  // Fetches state from Supabase on mount. Falls back to localStorage.
  useEffect(() => {
    (async () => {
      try {
        if (supabase) {
          const { data: row, error } = await supabase
            .from('planner_state')
            .select('data, updated_at')
            .eq('id', HOUSEHOLD_ID)
            .maybeSingle();

          if (!error && row?.data) {
            setData(mergeSeedRecipes(row.data));
            lastSavedAt.current = row.updated_at;
            setSyncStatus('synced');
            setLastSyncedAt(new Date());
            setDiagnostics(d => ({ ...d, lastLoadOk: new Date(), lastLoadError: null }));
            setLoading(false);
            return;
          }
          // Row doesn't exist yet — first run on this household
          if (!error && !row) {
            const fresh = DEFAULT_STATE;
            const timestamp = new Date().toISOString();
            setData(fresh);
            const ins = await supabase.from('planner_state')
              .insert({ id: HOUSEHOLD_ID, data: fresh, updated_at: timestamp });
            lastSavedAt.current = timestamp;
            setSyncStatus('synced');
            setLastSyncedAt(new Date());
            setDiagnostics(d => ({ ...d, lastLoadOk: new Date(), lastLoadError: ins.error?.message || null }));
            setLoading(false);
            return;
          }
          if (error) {
            console.warn('Supabase load failed:', error.message);
            setDiagnostics(d => ({ ...d, lastLoadError: error.message }));
          }
          setSyncStatus('offline');
        }
        // No Supabase or error — fall back to localStorage
        const raw = localStorage.getItem(STORAGE_KEY);
        setData(raw ? mergeSeedRecipes(JSON.parse(raw)) : DEFAULT_STATE);
      } catch (e) {
        console.warn('Initial load error:', e.message);
        setDiagnostics(d => ({ ...d, lastLoadError: e.message }));
        const raw = localStorage.getItem(STORAGE_KEY);
        setData(raw ? mergeSeedRecipes(JSON.parse(raw)) : DEFAULT_STATE);
        setSyncStatus('offline');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ── Save (debounced) — no isSyncing guard, retries on transient failure ──
  useEffect(() => {
    if (!data || loading) return;
    localChangePending.current = true;
    const t = setTimeout(async () => {
      // Always persist locally for offline use
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) {}

      if (!supabase) { localChangePending.current = false; return; }

      setSyncStatus('syncing');
      const timestamp = new Date().toISOString();
      lastSavedAt.current = timestamp;

      try {
        const { error } = await supabase
          .from('planner_state')
          .upsert({ id: HOUSEHOLD_ID, data, updated_at: timestamp });

        if (error) {
          saveAttempts.current += 1;
          setSyncStatus('offline');
          setDiagnostics(d => ({ ...d, lastSaveError: error.message, saveCount: d.saveCount + 1 }));
          console.warn('Save error:', error.message);
        } else {
          saveAttempts.current = 0;
          localChangePending.current = false;
          setSyncStatus('synced');
          setLastSyncedAt(new Date());
          setDiagnostics(d => ({ ...d, lastSaveOk: new Date(), lastSaveError: null, saveCount: d.saveCount + 1 }));
        }
      } catch (e) {
        setSyncStatus('offline');
        setDiagnostics(d => ({ ...d, lastSaveError: e.message }));
        console.warn('Save threw:', e.message);
      }
    }, 600); // slightly longer debounce — batches rapid edits
    return () => clearTimeout(t);
  }, [data, loading]);

  // ── Realtime subscription + automatic reconnection ────────
  useEffect(() => {
    if (!supabase) {
      setDiagnostics(d => ({ ...d, realtimeStatus: 'not-configured' }));
      return;
    }
    let channel = null;
    let cancelled = false;

    const setupChannel = () => {
      setDiagnostics(d => ({ ...d, realtimeStatus: 'connecting' }));
      channel = supabase
        .channel('planner-sync-' + HOUSEHOLD_ID)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'planner_state', filter: `id=eq.${HOUSEHOLD_ID}` },
          (payload) => {
            setDiagnostics(d => ({ ...d, incomingCount: d.incomingCount + 1 }));
            if (!payload.new?.data) return;
            if (payload.new.updated_at === lastSavedAt.current) return;
            if (localChangePending.current) return;
            setData(mergeSeedRecipes(payload.new.data));
            lastSavedAt.current = payload.new.updated_at;
            setSyncStatus('synced');
            setLastSyncedAt(new Date());
            bumpBadge(); // partner changed shared state while we're backgrounded
          }
        )
        .subscribe((status) => {
          setDiagnostics(d => ({ ...d, realtimeStatus: status.toLowerCase().replace('_', '-') }));
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            if (!cancelled) {
              console.warn('Realtime channel error, will retry in 5s');
              setTimeout(() => { if (!cancelled) { supabase.removeChannel(channel); setupChannel(); } }, 5000);
            }
          }
        });
    };

    setupChannel();
    return () => { cancelled = true; if (channel) supabase.removeChannel(channel); };
  }, []);

  // ── Pull-on-visibility: when app becomes visible, force-fetch latest ───
  // Handles the case where the phone was asleep and missed realtime updates.
  useEffect(() => {
    if (!supabase) return;
    const refetchFromServer = async () => {
      if (document.visibilityState !== 'visible') return;
      clearBadge(); // user is looking at the app — changes are seen
      if (localChangePending.current) return; // don't clobber unsaved local edits
      try {
        const { data: row, error } = await supabase
          .from('planner_state')
          .select('data, updated_at')
          .eq('id', HOUSEHOLD_ID)
          .maybeSingle();
        if (error || !row?.data) return;
        // Only apply if newer than what we have
        if (row.updated_at !== lastSavedAt.current) {
          setData(mergeSeedRecipes(row.data));
          lastSavedAt.current = row.updated_at;
          setSyncStatus('synced');
          setLastSyncedAt(new Date());
        }
      } catch (e) {
        console.warn('Visibility refetch failed:', e.message);
      }
    };
    document.addEventListener('visibilitychange', refetchFromServer);
    window.addEventListener('online', refetchFromServer);
    window.addEventListener('focus', refetchFromServer);
    clearBadge(); // fresh open — any lingering badge from a previous session is stale
    return () => {
      document.removeEventListener('visibilitychange', refetchFromServer);
      window.removeEventListener('online', refetchFromServer);
      window.removeEventListener('focus', refetchFromServer);
    };
  }, []);

  // ── PWA update detection ──────────────────────────────────
  useEffect(() => {
    const handleUpdate = (e) => setUpdateAvailable(e.detail);
    window.addEventListener('pwa-update-available', handleUpdate);
    return () => window.removeEventListener('pwa-update-available', handleUpdate);
  }, []);

  // ── Polling fallback ──────────────────────────────────────
  // Every 20 seconds, check Supabase for changes. This is belt-and-braces in
  // case realtime subscription has silently disconnected (which happens on
  // mobile networks and after device sleep).
  useEffect(() => {
    if (!supabase) return;
    const POLL_MS = 20000;
    let timeoutId = null;
    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;
      if (document.visibilityState !== 'visible') {
        timeoutId = setTimeout(poll, POLL_MS);
        return;
      }
      if (localChangePending.current) {
        timeoutId = setTimeout(poll, POLL_MS);
        return;
      }
      try {
        const { data: row, error } = await supabase
          .from('planner_state')
          .select('data, updated_at')
          .eq('id', HOUSEHOLD_ID)
          .maybeSingle();
        setDiagnostics(d => ({ ...d, pollCount: d.pollCount + 1 }));
        if (!error && row?.data && row.updated_at !== lastSavedAt.current) {
          setData(mergeSeedRecipes(row.data));
          lastSavedAt.current = row.updated_at;
          setSyncStatus('synced');
          setLastSyncedAt(new Date());
        }
      } catch (_) { /* silent */ }
      if (!cancelled) timeoutId = setTimeout(poll, POLL_MS);
    };

    timeoutId = setTimeout(poll, POLL_MS);
    return () => { cancelled = true; if (timeoutId) clearTimeout(timeoutId); };
  }, []);

  // Manual force-sync — user can tap the sync dot to trigger this
  const forceSync = async () => {
    if (!supabase) return;
    setSyncStatus('syncing');
    try {
      const { data: row, error } = await supabase
        .from('planner_state')
        .select('data, updated_at')
        .eq('id', HOUSEHOLD_ID)
        .maybeSingle();
      if (error) throw error;
      if (row?.data) {
        if (!localChangePending.current && row.updated_at !== lastSavedAt.current) {
          setData(mergeSeedRecipes(row.data));
          lastSavedAt.current = row.updated_at;
        }
      }
      setSyncStatus('synced');
      setLastSyncedAt(new Date());
      setDiagnostics(d => ({ ...d, lastLoadOk: new Date(), lastLoadError: null }));
    } catch (e) {
      setSyncStatus('offline');
      setDiagnostics(d => ({ ...d, lastLoadError: e.message }));
      console.warn('Force sync failed:', e.message);
    }
  };

  // Hard reset — wipes local data and pulls fresh from server.
  // Use this if a device gets out of sync and you want to force it to match the server.
  const hardResyncFromServer = async () => {
    if (!supabase) return;
    if (!window.confirm('Wipe local changes and pull fresh from server? Other devices keep their data.')) return;
    try {
      const { data: row, error } = await supabase
        .from('planner_state')
        .select('data, updated_at')
        .eq('id', HOUSEHOLD_ID)
        .maybeSingle();
      if (error) throw error;
      if (row?.data) {
        try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
        localChangePending.current = false;
        setData(mergeSeedRecipes(row.data));
        lastSavedAt.current = row.updated_at;
        setSyncStatus('synced');
        setLastSyncedAt(new Date());
        window.alert('Reset complete — local data replaced with server version.');
      } else {
        window.alert('No data found on server. Nothing to restore.');
      }
    } catch (e) {
      window.alert(`Reset failed: ${e.message}`);
    }
  };

  // Test write — runs a no-op upsert to verify the round-trip works
  const testWrite = async () => {
    if (!supabase) { window.alert('Supabase not configured on this build.'); return; }
    try {
      const { error } = await supabase
        .from('planner_state')
        .upsert({ id: HOUSEHOLD_ID, data, updated_at: new Date().toISOString() });
      if (error) {
        window.alert(`Test write FAILED: ${error.message}\n\nCheck your Supabase RLS policies and table permissions.`);
        setDiagnostics(d => ({ ...d, lastSaveError: error.message }));
      } else {
        window.alert(`Test write OK ✓\nHousehold: ${HOUSEHOLD_ID}\nOther devices should now receive this update.`);
        setDiagnostics(d => ({ ...d, lastSaveOk: new Date(), lastSaveError: null }));
      }
    } catch (e) {
      window.alert(`Test write THREW: ${e.message}`);
    }
  };

  const upsertRecipe = (r) => setData(d => {
    const exists = d.recipes.find(x => x.id === r.id);
    return {
      ...d,
      recipes: exists
        ? d.recipes.map(x => x.id === r.id ? r : x)
        : [...d.recipes, { ...r, id: r.id || uid() }],
    };
  });

  const deleteRecipe = (id) => setData(d => ({
    ...d,
    recipes: d.recipes.filter(r => r.id !== id),
    favourites: d.favourites.filter(fid => fid !== id),
    week: Object.fromEntries(Object.entries(d.week).map(([day, slot]) =>
      [day, slot?.recipeId === id ? null : slot])),
  }));

  const toggleFav = (id) => setData(d => ({
    ...d,
    favourites: d.favourites.includes(id) ? d.favourites.filter(f => f !== id) : [...d.favourites, id],
  }));

  const setDaySlot = (day, mealSlot, value) => setData(d => ({
    ...d,
    week: {
      ...d.week,
      [day]: { ...(d.week[day] || emptyDaySlots()), [mealSlot]: value },
    },
  }));

  const togglePantry = (name) => setData(d => ({
    ...d,
    pantry: d.pantry.includes(name) ? d.pantry.filter(p => p !== name) : [...d.pantry, name],
  }));

  const toggleCheck = (key) => setData(d => ({
    ...d,
    shoppingChecked: d.shoppingChecked.includes(key)
      ? d.shoppingChecked.filter(k => k !== key)
      : [...d.shoppingChecked, key],
  }));

  const clearChecks = () => setData(d => ({ ...d, shoppingChecked: [] }));
  const clearWeek = () => setData(d => ({ ...d, week: Object.fromEntries(DAYS.map(day => [day, emptyDaySlots()])) }));

  const logCook = (recipeId, entry) => setData(d => {
    const recipe = d.recipes.find(r => r.id === recipeId);
    // Build pantry decrement: remove from pantry any items that match recipe ingredients
    // (only items where the user has marked the ingredient as "in stock" via pantry toggle)
    const usedInRecipe = recipe ? recipe.ingredients.map(i => canonicalIngredientName(i.name)) : [];
    const newPantry = (d.pantry || []).filter(p => !usedInRecipe.includes(canonicalIngredientName(p)));
    const removed = (d.pantry || []).length - newPantry.length;
    return {
      ...d,
      recipes: d.recipes.map(r => r.id === recipeId
        ? { ...r, cookLog: [entry, ...(r.cookLog || [])].slice(0, 20) }
        : r
      ),
      pantry: newPantry,
      // Stash a hint for the UI showing what got removed
      lastDecrement: removed > 0 ? { recipeId, count: removed, when: Date.now() } : d.lastDecrement,
    };
  });

  const reorderAisles = (newOrder) => setData(d => ({ ...d, aisleOrder: newOrder }));

  const setDefaultServings = (n) => setData(d => ({ ...d, defaultServings: Math.max(1, Math.min(20, n)) }));

  // Store AI-generated nutrition info on a recipe
  const setRecipeNutrition = (recipeId, nutrition) => setData(d => ({
    ...d,
    recipes: d.recipes.map(r => r.id === recipeId ? { ...r, nutrition } : r),
  }));

  // ── Templates ───────────────────────────────────────────────
  const saveTemplate = (name) => {
    if (!name?.trim()) return;
    setData(d => ({
      ...d,
      templates: [...(d.templates || []), {
        id: uid(),
        name: name.trim(),
        week: JSON.parse(JSON.stringify(d.week)),
        createdAt: new Date().toISOString(),
      }],
    }));
  };
  const applyTemplate = (templateId) => {
    setData(d => {
      const t = (d.templates || []).find(t => t.id === templateId);
      if (!t) return d;
      return { ...d, week: JSON.parse(JSON.stringify(t.week)) };
    });
  };
  const deleteTemplate = (templateId) => setData(d => ({
    ...d,
    templates: (d.templates || []).filter(t => t.id !== templateId),
  }));
  // Mark a recipeId as "dismissed from discovery" so it doesn't reappear
  const dismissDiscovery = (recipeId) => setData(d => ({
    ...d,
    dismissedDiscovery: [...new Set([...(d.dismissedDiscovery || []), recipeId])],
  }));
  // Store AI-generated health score on a recipe
  const setRecipeHealthScore = (recipeId, healthScore) => setData(d => ({
    ...d,
    recipes: d.recipes.map(r => r.id === recipeId ? { ...r, healthScore } : r),
  }));

  const addCustomItem = (item) => setData(d => ({
    ...d,
    customShoppingItems: [...(d.customShoppingItems || []), { id: `custom-${uid()}`, ...item }],
  }));

  const deleteCustomItem = (id) => setData(d => ({
    ...d,
    customShoppingItems: (d.customShoppingItems || []).filter(i => i.id !== id),
    shoppingChecked: d.shoppingChecked.filter(k => k !== id),
  }));

  const fillWeekRandom = (onlyMealTypes = null) => {
    if (!data.recipes.length) return;
    const targetSlots = onlyMealTypes || MEAL_SLOTS;
    // Group recipes by meal type
    const byType = {};
    MEAL_SLOTS.forEach(s => { byType[s] = []; });
    data.recipes.forEach(r => {
      const t = r.mealType || 'dinner';
      if (byType[t]) byType[t].push(r);
    });
    // Shuffle each pool
    Object.keys(byType).forEach(t => { byType[t] = byType[t].sort(() => Math.random() - 0.5); });

    const newWeek = { ...data.week };
    const idx = {}; MEAL_SLOTS.forEach(s => { idx[s] = 0; });
    DAYS.forEach(day => {
      const daySlots = { ...(newWeek[day] || emptyDaySlots()) };
      targetSlots.forEach(mealSlot => {
        if (!daySlots[mealSlot] && byType[mealSlot].length > 0) {
          const pool = byType[mealSlot];
          const recipe = pool[idx[mealSlot] % pool.length];
          idx[mealSlot]++;
          daySlots[mealSlot] = { recipeId: recipe.id, servings: data.defaultServings || recipe.servings };
        }
      });
      newWeek[day] = daySlots;
    });
    setData(d => ({ ...d, week: newWeek }));
  };

  const markLeftover = (sourceDay, mealSlot) => {
    const idx = DAYS.indexOf(sourceDay);
    const nextDay = DAYS[idx + 1];
    if (!nextDay) return;
    const slot = data.week[sourceDay]?.[mealSlot];
    if (!slot || slot.isLeftover) return;
    const recipe = data.recipes.find(r => r.id === slot.recipeId);
    setData(d => ({
      ...d,
      week: {
        ...d.week,
        [nextDay]: {
          ...(d.week[nextDay] || emptyDaySlots()),
          [mealSlot]: { isLeftover: true, fromDay: sourceDay, fromMealSlot: mealSlot, recipeName: recipe?.name || '' },
        },
      },
    }));
  };

  const markSkipped = (day, mealSlot) => setData(d => ({
    ...d,
    week: {
      ...d.week,
      [day]: { ...(d.week[day] || emptyDaySlots()), [mealSlot]: { isSkipped: true } },
    },
  }));

  // Shopping-list pending/total item counts, for the Shop dock badge and Today's progress row.
  const shoppingSummary = useMemo(() => {
    if (!data) return { pending: 0, total: 0 };
    const byAisle = aggregateShoppingList(data.week, data.recipes, data.pantry);
    (data.customShoppingItems || []).forEach(item => {
      if (!byAisle[item.aisle]) byAisle[item.aisle] = [];
      byAisle[item.aisle].push({ units: [{ key: item.id }] });
    });
    let pending = 0, total = 0;
    Object.values(byAisle).forEach(arr => arr.forEach(group => {
      total++;
      const checked = group.units.every(u => data.shoppingChecked.includes(u.key));
      if (!checked) pending++;
    }));
    return { pending, total };
  }, [data]);

  if (loading || !data) return <Loader />;

  const openRecipe = openRecipeId ? data.recipes.find(r => r.id === openRecipeId) : null;

  const filteredRecipes = data.recipes.filter(r => {
    // Sub-tab filter (Breakfast / Lunch+Dinner / Snacks)
    if (recipeTab === 'breakfast' && r.mealType !== 'breakfast') return false;
    if (recipeTab === 'lunch-dinner' && r.mealType !== 'lunch' && r.mealType !== 'dinner') return false;
    if (recipeTab === 'snack' && r.mealType !== 'snack') return false;
    if (activeFilters.favs && !data.favourites.includes(r.id)) return false;
    if (activeFilters.tags.length && !activeFilters.tags.every(t => r.tags?.includes(t))) return false;
    if (activeFilters.mealType !== 'all' && r.mealType !== activeFilters.mealType) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!r.name.toLowerCase().includes(s) &&
          !r.ingredients.some(i => i.name.toLowerCase().includes(s)) &&
          !r.cuisine?.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const weekCount = Object.values(data.week).reduce((sum, daySlots) => {
    if (!daySlots) return sum;
    return sum + Object.values(daySlots).filter(s => s && !s.isLeftover).length;
  }, 0);

  // If cook mode is active, render it full screen
  if (cookModeRecipe) {
    return <CookModeView
      recipe={cookModeRecipe}
      onClose={() => setCookModeRecipe(null)}
      onLogCook={(entry) => logCook(cookModeRecipe.id, entry)}
      onUpdateSteps={(newSteps) => upsertRecipe({ ...cookModeRecipe, steps: newSteps })}
    />;
  }

  return (
    <div className="mp-root">
      {updateAvailable && (
        <UpdateBanner
          onUpdate={() => updateAvailable.updateSW(true)}
          onDismiss={() => setUpdateAvailable(null)}
        />
      )}
      {tab !== 'today' && tab !== 'shopping' && (
        <header className="mp-header">
          <div>
            <div className="mp-meta">{getDateLabel()}</div>
            <h1 className="mp-display mp-title">
              {{ recipes: 'Recipes', week: 'This Week', pantry: 'Pantry' }[tab]}
              {tab === 'recipes' && <span className="mp-title-count">{filteredRecipes.length} of {data.recipes.length}</span>}
              {tab === 'week' && weekCount > 0 && <span className="mp-title-count">{weekCount} {weekCount === 1 ? 'meal' : 'meals'}</span>}
            </h1>
          </div>
          <div className="mp-header-actions">
            <SyncDot status={syncStatus} hasSupabase={!!supabase} lastSyncedAt={lastSyncedAt} onForceSync={forceSync} />
            <button className="mp-icon-btn" onClick={() => setSettingsOpen(true)} title="Tools"><SlidersHorizontal size={18} /></button>
            {tab === 'recipes' && <>
              <button className="mp-icon-btn" onClick={() => setImporting(true)} title="Import from URL"><Link size={18} /></button>
              <button className={`mp-icon-btn ${(activeFilters.tags.length || activeFilters.favs || activeFilters.mealType !== 'all') ? 'mp-icon-btn-active' : ''}`} onClick={() => setFilterOpen(true)}><Filter size={18} /></button>
              <button className="mp-icon-btn mp-icon-btn-primary" onClick={() => setEditing({})}><Plus size={20} /></button>
            </>}
            {tab === 'week' && <>
              <div className="mp-shuffle-menu-wrap">
                <button className="mp-icon-btn" onClick={() => setShuffleMenuOpen(s => !s)} title="Fill randomly">
                  <Shuffle size={18} />
                </button>
                {shuffleMenuOpen && (
                  <>
                    <div className="mp-shuffle-menu-backdrop" onClick={() => setShuffleMenuOpen(false)} />
                    <div className="mp-shuffle-menu">
                      <button onClick={() => { fillWeekRandom(); setShuffleMenuOpen(false); }}>Fill empty slots (all meals)</button>
                      {MEAL_TYPES.map(mt => (
                        <button key={mt.id} onClick={() => { fillWeekRandom([mt.id]); setShuffleMenuOpen(false); }}>
                          {mt.emoji} Just fill {mt.label.toLowerCase()}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              {weekCount > 0 && <button className="mp-icon-btn" onClick={() => { if (window.confirm('Clear the whole week?')) clearWeek(); }}><RotateCcw size={18} /></button>}
            </>}
          </div>
        </header>
      )}

      {tab === 'recipes' && (
        <>
          <div className="mp-search-row">
            <div className="mp-search">
              <Search size={16} />
              <input type="text" placeholder="Search recipes & ingredients…" value={search} onChange={e => setSearch(e.target.value)} />
              {search && <button className="mp-search-clear" onClick={() => setSearch('')}><X size={14} /></button>}
            </div>
          </div>
          <div className="mp-subtabs">
            {[
              { id: 'all',          label: 'All' },
              { id: 'breakfast',    label: 'Breakfast' },
              { id: 'lunch-dinner', label: 'Lunch & Dinner' },
              { id: 'snack',        label: 'Snacks' },
            ].map(t => (
              <button
                key={t.id}
                className={`mp-subtab ${recipeTab === t.id ? 'mp-subtab-on' : ''}`}
                onClick={() => setRecipeTab(t.id)}
              >{t.label}</button>
            ))}
          </div>
        </>
      )}

      <main className={(tab === 'today' || tab === 'shopping') ? 'mp-main mp-main-today' : 'mp-main'}>
        {tab === 'today' && <TodayTab
          data={data}
          syncStatus={syncStatus} hasSupabase={!!supabase} lastSyncedAt={lastSyncedAt} onForceSync={forceSync}
          shoppingSummary={shoppingSummary}
          onOpenTools={() => setSettingsOpen(true)}
          onOpenRecipe={setOpenRecipeId}
          onStartCook={(recipe) => setCookModeRecipe(recipe)}
          onGoToShopping={() => setTab('shopping')}
          onCookTonight={() => setCookTonightOpen(true)}
        />}
        {tab === 'recipes' && <RecipesTab recipes={filteredRecipes} favourites={data.favourites} week={data.week} onOpen={setOpenRecipeId} onToggleFav={toggleFav} isEmpty={data.recipes.length === 0} onOpenDiscover={() => setDiscoveryOpen(true)} />}
        {tab === 'week' && <WeekTab week={data.week} recipes={data.recipes} onOpen={setOpenRecipeId} onUnassign={(day, mealSlot) => setDaySlot(day, mealSlot, null)} onMarkLeftover={markLeftover} onMarkSkipped={markSkipped} onOpenTemplates={() => setTemplatesOpen(true)} onOpenTimeline={() => setTimelineOpen(true)} />}
        {tab === 'shopping' && <ShoppingTab
          data={data} onToggleCheck={toggleCheck} onReorderAisles={reorderAisles} onAddCustom={addCustomItem} onDeleteCustom={deleteCustomItem}
          onClearChecks={clearChecks}
          syncStatus={syncStatus} hasSupabase={!!supabase} lastSyncedAt={lastSyncedAt} onForceSync={forceSync}
          onOpenTools={() => setSettingsOpen(true)}
        />}
        {tab === 'pantry' && <PantryTab recipes={data.recipes} pantry={data.pantry} onToggle={togglePantry} onOpenRecipe={setOpenRecipeId} onInventOpen={() => setInventOpen(true)} onFridgeOpen={() => setFridgeOpen(true)} />}
      </main>

      <nav className="mp-bottom-nav">
        <div className="mp-dock">
          <NavBtn icon={<Sun size={18} />} label="Today" active={tab === 'today'} onClick={() => setTab('today')} />
          <NavBtn icon={<BookOpen size={18} />} label="Recipes" active={tab === 'recipes'} onClick={() => setTab('recipes')} />
          <NavBtn icon={<Calendar size={18} />} label="Week" active={tab === 'week'} onClick={() => setTab('week')} />
          <NavBtn icon={<ShoppingBag size={18} />} label="Shop" active={tab === 'shopping'} onClick={() => setTab('shopping')} badge={shoppingSummary.pending || null} />
          <NavBtn icon={<Package size={18} />} label="Pantry" active={tab === 'pantry'} onClick={() => setTab('pantry')} />
        </div>
      </nav>

      {openRecipe && (
        <RecipeDetailSheet
          recipe={openRecipe} week={data.week} isFav={data.favourites.includes(openRecipe.id)}
          defaultServings={data.defaultServings || 2}
          onClose={() => setOpenRecipeId(null)} onToggleFav={() => toggleFav(openRecipe.id)}
          onEdit={() => { setEditing(openRecipe); setOpenRecipeId(null); }}
          onDelete={() => { if (window.confirm(`Delete "${openRecipe.name}"?`)) { deleteRecipe(openRecipe.id); setOpenRecipeId(null); } }}
          onAssignDay={(day, mealSlot, servings) => setDaySlot(day, mealSlot, { recipeId: openRecipe.id, servings })}
          onUnassignDay={(day, mealSlot) => setDaySlot(day, mealSlot, null)}
          onStartCook={() => { setOpenRecipeId(null); setCookModeRecipe(openRecipe); }}
          onNutritionUpdate={setRecipeNutrition}
          onHealthScoreUpdate={setRecipeHealthScore}
          onSaveSwapped={(r) => upsertRecipe(applyRecipeDefaults(r))}
        />
      )}

      {editing !== null && (
        <EditRecipeSheet recipe={editing} onClose={() => setEditing(null)} onSave={(r) => { upsertRecipe(r); setEditing(null); }} />
      )}

      {filterOpen && (
        <FilterSheet filters={activeFilters} setFilters={setActiveFilters} favourites={data.favourites} onClose={() => setFilterOpen(false)} />
      )}

      {importing && (
        <ImportSheet
          onClose={() => setImporting(false)}
          onSave={(r) => { upsertRecipe({ ...applyRecipeDefaults(r), id: uid() }); setImporting(false); }}
        />
      )}

      {settingsOpen && (
        <SettingsSheet
          defaultServings={data.defaultServings || 2}
          onSetServings={setDefaultServings}
          onClose={() => setSettingsOpen(false)}
          diagnostics={diagnostics}
          householdId={HOUSEHOLD_ID}
          hasSupabase={!!supabase}
          onForceSync={forceSync}
          onTestWrite={testWrite}
          onHardResync={hardResyncFromServer}
          theme={data.theme || 'auto'}
          onSetTheme={(t) => setData(d => ({ ...d, theme: t }))}
          onOpenCookHistory={() => { setSettingsOpen(false); setCookHistoryOpen(true); }}
          onInventOpen={() => { setSettingsOpen(false); setInventOpen(true); }}
          onFridgeOpen={() => { setSettingsOpen(false); setFridgeOpen(true); }}
          onOpenTimeline={() => { setSettingsOpen(false); setTimelineOpen(true); }}
          onOpenTemplates={() => { setSettingsOpen(false); setTemplatesOpen(true); }}
          syncStatus={syncStatus}
        />
      )}

      {cookTonightOpen && (
        <CookTonightSheet
          recipes={data.recipes}
          favourites={data.favourites}
          pantry={data.pantry}
          onClose={() => setCookTonightOpen(false)}
          onCookIt={(recipe) => {
            const todayKey = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
            setDaySlot(todayKey, 'dinner', { recipeId: recipe.id, servings: data.defaultServings || 2 });
            setCookTonightOpen(false);
            if (recipe.steps?.length) setCookModeRecipe(recipe); else setOpenRecipeId(recipe.id);
          }}
        />
      )}

      {inventOpen && (
        <InventRecipeSheet
          pantry={data.pantry}
          recipes={data.recipes}
          defaultServings={data.defaultServings || 2}
          onClose={() => setInventOpen(false)}
          onSaveRecipe={(r) => { upsertRecipe({ ...applyRecipeDefaults(r), id: uid() }); }}
        />
      )}

      {templatesOpen && (
        <TemplatesSheet
          templates={data.templates || []}
          week={data.week}
          recipes={data.recipes}
          onClose={() => setTemplatesOpen(false)}
          onSave={saveTemplate}
          onApply={applyTemplate}
          onDelete={deleteTemplate}
        />
      )}

      {timelineOpen && (
        <TimelineSheet
          week={data.week}
          recipes={data.recipes}
          onClose={() => setTimelineOpen(false)}
        />
      )}

      {discoveryOpen && (
        <DiscoverySheet
          recipes={data.recipes}
          favourites={data.favourites}
          dismissed={data.dismissedDiscovery || []}
          defaultServings={data.defaultServings || 2}
          onClose={() => setDiscoveryOpen(false)}
          onSave={(r) => upsertRecipe({ ...applyRecipeDefaults(r), id: uid() })}
          onDismiss={dismissDiscovery}
        />
      )}

      {cookHistoryOpen && (
        <CookHistorySheet
          recipes={data.recipes}
          onClose={() => setCookHistoryOpen(false)}
          onOpenRecipe={setOpenRecipeId}
        />
      )}

      {fridgeOpen && (
        <FridgePhotoSheet
          onClose={() => setFridgeOpen(false)}
          onAddPantryItems={(items) => setData(d => ({
            ...d,
            pantry: [...new Set([...d.pantry, ...items])],
          }))}
        />
      )}
    </div>
  );
}

// ============================================================
// SUB-COMPONENTS
// ============================================================
function ShareButton({ title, buildText, className, size = 18, label }) {
  const [copied, setCopied] = useState(false);
  const doShare = async (e) => {
    e.stopPropagation();
    const res = await shareText(title, buildText());
    if (res === 'copied') {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  return (
    <button className={className || 'mp-icon-btn'} onClick={doShare} title={copied ? 'Copied to clipboard' : 'Share'} aria-label="Share">
      {copied ? <Check size={size} /> : <Share2 size={size} />}
      {label !== undefined && <span>{copied ? 'Copied' : label}</span>}
    </button>
  );
}

function SyncDot({ status, hasSupabase, lastSyncedAt, onForceSync }) {
  if (!hasSupabase) return null;
  const map = {
    idle:    { cls: 'mp-sync-idle',    title: 'Connecting…' },
    syncing: { cls: 'mp-sync-saving',  title: 'Saving…' },
    synced:  { cls: 'mp-sync-synced',  title: 'Synced — tap to refresh' },
    offline: { cls: 'mp-sync-offline', title: 'Offline — tap to retry' },
  };
  const { cls, title } = map[status] || map.idle;

  // Format "last synced" tooltip
  let tooltip = title;
  if (lastSyncedAt && status === 'synced') {
    const seconds = Math.floor((Date.now() - lastSyncedAt.getTime()) / 1000);
    if (seconds < 60) tooltip = `Synced just now — tap to refresh`;
    else if (seconds < 3600) tooltip = `Synced ${Math.floor(seconds / 60)}m ago — tap to refresh`;
    else tooltip = `Synced ${Math.floor(seconds / 3600)}h ago — tap to refresh`;
  }

  return (
    <button
      className="mp-sync-dot-hit"
      title={tooltip}
      onClick={onForceSync}
      aria-label={tooltip}
    >
      <span className={`mp-sync-dot ${cls}`} />
    </button>
  );
}

function UpdateBanner({ onUpdate, onDismiss }) {
  return (
    <div className="mp-update-banner">
      <RefreshCw size={14} />
      <span>New version available</span>
      <button className="mp-update-btn" onClick={onUpdate}>Refresh</button>
      <button className="mp-update-dismiss" onClick={onDismiss} aria-label="Dismiss"><X size={14} /></button>
    </div>
  );
}

function Loader() {
  return (
    <div className="mp-root mp-loader">
      <div className="mp-display mp-loader-text">setting the table…</div>
    </div>
  );
}

function NavBtn({ icon, label, active, onClick, badge }) {
  return (
    <button className={`mp-nav-btn ${active ? 'mp-nav-active' : ''}`} onClick={onClick}>
      <div className="mp-nav-icon-wrap">
        {icon}
        {badge ? <span className="mp-nav-badge">{badge}</span> : null}
      </div>
      <span className="mp-nav-label">{label}</span>
    </button>
  );
}

const SLOT_TIMES = {
  breakfast: { h: 8,  m: 0,  label: 'Breakfast' },
  lunch:     { h: 13, m: 0,  label: 'Lunch' },
  snack:     { h: 16, m: 0,  label: 'Snack' },
  dinner:    { h: 19, m: 30, label: 'Dinner' },
};

function formatSlotTime(slotId) {
  const t = SLOT_TIMES[slotId];
  return `${String(t.h).padStart(2, '0')}:${String(t.m).padStart(2, '0')}`;
}

function slotMinutes(slotId) {
  const t = SLOT_TIMES[slotId];
  return t.h * 60 + t.m;
}

function describeSlot(entry, recipes) {
  if (!entry) return { text: 'Nothing planned', empty: true };
  if (entry.isSkipped) return { text: 'Eating out', skipped: true };
  if (entry.isLeftover) return { text: `${entry.recipeName || 'Leftovers'} — leftovers`, leftover: true };
  const recipe = recipes.find(r => r.id === entry.recipeId);
  return { text: recipe?.name || 'Recipe', recipe };
}

function TodayTab({ data, syncStatus, hasSupabase, lastSyncedAt, onForceSync, shoppingSummary, onOpenTools, onOpenRecipe, onStartCook, onGoToShopping, onCookTonight }) {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.';
  const nowMinutes = hour * 60 + now.getMinutes();

  const todayIdx = now.getDay() === 0 ? 6 : now.getDay() - 1;
  const todayKey = DAYS[todayIdx];
  const tomorrowKey = DAYS[(todayIdx + 1) % 7];

  const orderedSlots = MEAL_SLOTS
    .map(slotId => ({ slotId, entry: data.week[todayKey]?.[slotId] || null }))
    .sort((a, b) => slotMinutes(a.slotId) - slotMinutes(b.slotId));

  const pastSlots = orderedSlots.filter(s => slotMinutes(s.slotId) < nowMinutes && s.entry);
  const nextSlot = orderedSlots.find(s => slotMinutes(s.slotId) >= nowMinutes && s.entry);

  const tomorrowSlot = MEAL_SLOTS
    .map(slotId => ({ slotId, entry: data.week[tomorrowKey]?.[slotId] || null }))
    .sort((a, b) => slotMinutes(a.slotId) - slotMinutes(b.slotId))
    .find(s => s.entry && !s.entry.isSkipped);

  const shopPct = shoppingSummary.total > 0 ? Math.round(((shoppingSummary.total - shoppingSummary.pending) / shoppingSummary.total) * 100) : 100;
  const shopSummaryText = shoppingSummary.pending > 0
    ? `${shoppingSummary.pending} ${shoppingSummary.pending === 1 ? 'item' : 'items'} left to get`
    : 'All done';

  const nextDesc = nextSlot ? describeSlot(nextSlot.entry, data.recipes) : null;
  // Show the "Cook tonight?" CTA while dinner is undecided and it's not late night
  const showCookTonight = !data.week[todayKey]?.dinner && now.getHours() < 21;

  return (
    <div className="mp-today">
      <div className="mp-today-header">
        <div>
          <div className="mp-meta">{getDateLabel()}</div>
          <h1 className="mp-display mp-today-greeting">{greeting}</h1>
        </div>
        <div className="mp-header-actions">
          <SyncDot status={syncStatus} hasSupabase={hasSupabase} lastSyncedAt={lastSyncedAt} onForceSync={onForceSync} />
          <button className="mp-icon-btn" onClick={onOpenTools} title="Tools"><SlidersHorizontal size={18} /></button>
        </div>
      </div>

      <div className="mp-today-timeline">
        <div className="mp-today-rail" />

        {pastSlots.map(({ slotId, entry }) => {
          const d = describeSlot(entry, data.recipes);
          return (
            <div className="mp-timeline-row" key={slotId}>
              <span className="mp-timeline-dot-wrap"><span className="mp-timeline-dot mp-timeline-dot-past" /></span>
              <div className="mp-timeline-content">
                <div className="mp-timeline-label">{formatSlotTime(slotId)} · {SLOT_TIMES[slotId].label}</div>
                <div className="mp-timeline-past-text">{d.text}</div>
              </div>
            </div>
          );
        })}

        {nextSlot && (
          <div className="mp-timeline-row">
            <span className="mp-timeline-dot-wrap"><span className="mp-timeline-dot mp-timeline-dot-next" /></span>
            <div className="mp-timeline-content">
              <div className="mp-timeline-label mp-timeline-label-next">
                {formatSlotTime(nextSlot.slotId)} · {nextSlot.slotId === 'dinner' ? 'Tonight' : SLOT_TIMES[nextSlot.slotId].label}
              </div>
              {nextDesc.recipe ? (
                <div className="mp-tonight-card">
                  <div
                    className={`mp-tonight-photo ${!nextDesc.recipe.photo ? 'mp-photo-stripe' : ''}`}
                    style={nextDesc.recipe.photo ? { backgroundImage: `url(${nextDesc.recipe.photo})` } : undefined}
                  >
                    {!nextDesc.recipe.photo && <span className="mp-photo-stripe-label">dish photo</span>}
                    <span className="mp-tonight-scrim" />
                    <span className="mp-tonight-chip">{nextDesc.recipe.time || ''}{(nextSlot.entry.servings || nextDesc.recipe.servings) ? ` · ×${nextSlot.entry.servings || nextDesc.recipe.servings}` : ''}</span>
                    <span className="mp-tonight-title">{nextDesc.recipe.name}</span>
                  </div>
                  <div className="mp-tonight-actions">
                    <button className="mp-tonight-btn-primary" onClick={() => onStartCook(nextDesc.recipe)}>
                      <Play size={15} fill="currentColor" /> Cook now
                    </button>
                    <button className="mp-tonight-btn-secondary" onClick={() => onOpenRecipe(nextDesc.recipe.id)}>Recipe</button>
                  </div>
                </div>
              ) : (
                <div className="mp-timeline-next-text">{nextDesc.text}</div>
              )}
            </div>
          </div>
        )}

        {showCookTonight && (
          <div className="mp-timeline-row">
            <span className="mp-timeline-dot-wrap"><span className="mp-timeline-dot mp-timeline-dot-next" /></span>
            <div className="mp-timeline-content">
              <div className="mp-timeline-label mp-timeline-label-next">{formatSlotTime('dinner')} · Tonight</div>
              <button className="mp-cook-tonight-cta" onClick={onCookTonight}>
                <span className="mp-cook-tonight-title">Nothing decided yet.</span>
                <span className="mp-cook-tonight-sub"><Sparkles size={13} /> Cook tonight? Let the app pick</span>
              </button>
            </div>
          </div>
        )}

        <div className="mp-timeline-row">
          <span className="mp-timeline-dot-wrap"><span className="mp-timeline-dot mp-timeline-dot-past" /></span>
          <button className="mp-shopping-progress-row" onClick={onGoToShopping}>
            <div className="mp-timeline-label">Shopping</div>
            <div className="mp-shopping-progress-text">{shopSummaryText}</div>
            <div className="mp-shopping-progress-track"><div className="mp-shopping-progress-fill" style={{ width: `${shopPct}%` }} /></div>
          </button>
        </div>

        <div className="mp-timeline-row mp-timeline-row-last">
          <span className="mp-timeline-dot-wrap"><span className="mp-timeline-dot mp-timeline-dot-hollow" /></span>
          <div className="mp-timeline-content">
            <div className="mp-timeline-label">Tomorrow</div>
            {tomorrowSlot ? (
              <div className="mp-timeline-tomorrow-text">
                {describeSlot(tomorrowSlot.entry, data.recipes).text} <span className="mp-timeline-tomorrow-slot">· {SLOT_TIMES[tomorrowSlot.slotId].label.toLowerCase()}</span>
              </div>
            ) : (
              <div className="mp-timeline-tomorrow-text mp-timeline-tomorrow-empty">Nothing planned yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CookTonightSheet({ recipes, favourites, pantry, onClose, onCookIt }) {
  const [phase, setPhase] = useState('ask'); // ask | loading | result
  const [pick, setPick] = useState(null);    // { recipe, reason, viaFallback }
  const [constraint, setConstraint] = useState(null);
  const excludeIds = useRef([]);

  const avgRating = (r) => {
    const log = r.cookLog || [];
    return log.length ? log.reduce((s, e) => s + (e.rating || 0), 0) / log.length : 0;
  };
  const cookedWithinDays = (r, days) => {
    const cutoff = Date.now() - days * 86400000;
    return (r.cookLog || []).some(e => new Date(e.date).getTime() > cutoff);
  };

  // Offline / AI-failure fallback: favourites not cooked in 14 days, best-rated first.
  const deterministicPick = () => {
    const pool = recipes
      .filter(r => (r.mealType || 'dinner') === 'dinner')
      .filter(r => !excludeIds.current.includes(r.id))
      .filter(r => !cookedWithinDays(r, 14));
    const favs = pool.filter(r => favourites.includes(r.id));
    const ranked = (favs.length ? favs : pool)
      .sort((a, b) => avgRating(b) - avgRating(a) || a.name.localeCompare(b.name));
    return ranked[0] || recipes.find(r => !excludeIds.current.includes(r.id)) || null;
  };

  const suggest = async (timeConstraint) => {
    setPhase('loading');
    const candidates = recipes
      .filter(r => (r.mealType || 'dinner') === 'dinner')
      .filter(r => !excludeIds.current.includes(r.id))
      .map(r => ({
        id: r.id, name: r.name, tags: (r.tags || []).slice(0, 4), time: r.time || '',
        fav: favourites.includes(r.id), avgRating: Math.round(avgRating(r) * 10) / 10 || undefined,
      }));
    const recentNames = recipes.filter(r => cookedWithinDays(r, 7)).map(r => r.name);
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 300,
          system: 'You pick tonight\'s dinner for a household. Decisive, warm, no waffle. Return ONLY JSON.',
          messages: [{
            role: 'user',
            content: `Pick exactly ONE dinner for tonight from these candidates (choose by id, only from this list):
${JSON.stringify(candidates)}

Pantry on hand: ${pantry.length ? pantry.join(', ') : '(unknown)'}
Cooked in the last 7 days (avoid repeats): ${recentNames.length ? recentNames.join(', ') : 'nothing'}
${timeConstraint ? `Time available tonight: ${timeConstraint}.` : 'No time constraint.'}
${tasteBlock(recipes)}
Favour favourites (fav: true) and highly rated recipes, but weigh variety and the time constraint.
Return ONLY this JSON: {"recipeId": "...", "reason": "one short warm sentence why this one tonight"}`
          }],
        }),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('parse error');
      const parsed = JSON.parse(match[0]);
      const recipe = recipes.find(r => r.id === parsed.recipeId && !excludeIds.current.includes(r.id));
      if (!recipe) throw new Error('invalid pick');
      excludeIds.current.push(recipe.id);
      setPick({ recipe, reason: parsed.reason || 'Sounded right for tonight.', viaFallback: false });
      setPhase('result');
    } catch (_) {
      const recipe = deterministicPick();
      if (!recipe) { onClose(); return; }
      excludeIds.current.push(recipe.id);
      setPick({ recipe, reason: "A favourite you haven't had in a while.", viaFallback: true });
      setPhase('result');
    }
  };

  const start = (c) => { setConstraint(c); suggest(c); };

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Cook tonight?</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body" style={{ paddingBottom: 32 }}>
          {phase === 'ask' && (
            <>
              <p className="mp-pantry-blurb" style={{ marginTop: 0 }}>One answer, no scrolling. How much time have you got?</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button className="mp-btn" onClick={() => start('about 20 minutes')}>⚡ 20 minutes</button>
                <button className="mp-btn" onClick={() => start('up to an hour')}>🕐 Up to an hour</button>
                <button className="mp-btn mp-btn-primary" onClick={() => start(null)}>🍳 Whatever it takes</button>
              </div>
            </>
          )}
          {phase === 'loading' && (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <RefreshCw size={28} className="mp-sync-spin" style={{ color: 'var(--accent)', marginBottom: 12 }} />
              <div className="mp-pantry-blurb">Choosing tonight's dinner…</div>
            </div>
          )}
          {phase === 'result' && pick && (
            <>
              <div className="mp-invent-result" style={{ borderColor: 'rgba(var(--accent-rgb), .5)' }}>
                <div className="mp-invent-result-name" style={{ fontSize: 22 }}>{pick.recipe.name}</div>
                <div className="mp-invent-result-meta">
                  {[pick.recipe.cuisine, pick.recipe.time || `serves ${pick.recipe.servings}`].filter(Boolean).join(' · ')}
                </div>
                <p style={{ fontFamily: "'Fraunces', serif", fontStyle: 'italic', fontSize: 15, color: 'var(--ink2)', margin: '10px 0 0', lineHeight: 1.5 }}>
                  “{pick.reason}”
                </p>
                {pick.viaFallback && (
                  <div className="mp-tiny" style={{ marginTop: 6 }}>picked from your favourites (offline)</div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button className="mp-btn mp-btn-ghost" onClick={() => suggest(constraint)}>
                  <Shuffle size={15} /> Try another
                </button>
                <button className="mp-btn mp-btn-primary" onClick={() => onCookIt(pick.recipe)}>
                  <Play size={15} /> Cook it
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function RecipesTab({ recipes, favourites, week, onOpen, onToggleFav, isEmpty, onOpenDiscover }) {
  if (isEmpty) return <div className="mp-empty"><div className="mp-display mp-empty-title">An empty kitchen.</div><p className="mp-empty-text">Tap + to add your first recipe.</p></div>;

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const todayKey = DAYS[now.getDay() === 0 ? 6 : now.getDay() - 1];
  const tonightEntry = MEAL_SLOTS
    .map(id => ({ id, entry: week?.[todayKey]?.[id] || null }))
    .sort((a, b) => slotMinutes(a.id) - slotMinutes(b.id))
    .find(s => slotMinutes(s.id) >= nowMinutes && s.entry?.recipeId && !s.entry.isLeftover && !s.entry.isSkipped);
  const tonightRecipeId = tonightEntry?.entry.recipeId || null;

  return (
    <>
      <div style={{padding:'0 16px 12px'}}>
        <button className="mp-invent-btn" style={{marginBottom:0}} onClick={onOpenDiscover}>
          <Sparkles size={16} />
          <div style={{flex:1, textAlign:'left'}}>
            <div style={{fontWeight:500, fontSize:14}}>Discover new recipes</div>
            <div style={{fontSize:11, opacity:0.7, marginTop:2}}>5 personalised ideas based on your collection</div>
          </div>
          <ChevronRight size={16} />
        </button>
      </div>
      {recipes.length === 0 ? (
        <div className="mp-empty"><div className="mp-display mp-empty-title">Nothing matches.</div><p className="mp-empty-text">Try clearing your search or filters.</p></div>
      ) : (
        <div className="mp-recipe-grid">
          {recipes.map(r => <RecipeCard key={r.id} recipe={r} isFav={favourites.includes(r.id)} isHero={r.id === tonightRecipeId} onOpen={() => onOpen(r.id)} onToggleFav={() => onToggleFav(r.id)} />)}
        </div>
      )}
    </>
  );
}

function RecipeCard({ recipe, isFav, isHero, onOpen, onToggleFav }) {
  // Smart suggestion badge — show if the recipe hasn't been cooked recently
  // but has been cooked at least once before (we know they like it).
  const cookLog = recipe.cookLog || [];
  const lastCook = cookLog[0];
  let staleBadge = null;
  if (lastCook && cookLog.length >= 1) {
    const daysSince = Math.floor((Date.now() - new Date(lastCook.date).getTime()) / 86400000);
    const avgRating = cookLog.reduce((s, e) => s + (e.rating || 0), 0) / cookLog.length;
    if (daysSince >= 28 && avgRating >= 3.5) {
      staleBadge = { text: `${Math.floor(daysSince / 7)}w ago` };
    } else if (daysSince <= 3) {
      staleBadge = { text: 'just cooked' };
    }
  }
  const meta = [recipe.cuisine, recipe.time || `serves ${recipe.servings}`].filter(Boolean).join(' · ');

  return (
    <div
      className={`mp-rcard ${isHero ? 'mp-rcard-hero' : ''} ${!recipe.photo ? 'mp-photo-stripe' : ''}`}
      style={recipe.photo ? { backgroundImage: `url(${recipe.photo})` } : undefined}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }}
    >
      <span className="mp-rcard-scrim" />
      {(isHero || staleBadge) && (
        <span className="mp-rcard-badge">{isHero ? 'ON TONIGHT' : staleBadge.text}</span>
      )}
      <button
        className={`mp-rcard-fav ${isFav ? 'mp-rcard-fav-on' : ''}`}
        onClick={(e) => { e.stopPropagation(); onToggleFav(); }}
        aria-label={isFav ? 'Unfavourite' : 'Favourite'}
      >
        <Star size={15} fill={isFav ? 'currentColor' : 'none'} />
      </button>
      <span className="mp-rcard-text">
        <span className={`mp-rcard-title ${isHero ? 'mp-rcard-title-hero' : ''}`}>{recipe.name}</span>
        {meta && <span className="mp-rcard-meta">{meta}</span>}
      </span>
    </div>
  );
}

function WeekTab({ week, recipes, onOpen, onUnassign, onMarkLeftover, onMarkSkipped, onOpenTemplates, onOpenTimeline }) {
  const todayIdx = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('week-view-mode') || 'expanded');
  const [expandedDays, setExpandedDays] = useState(() => new Set([DAYS[todayIdx]]));
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewResult, setReviewResult] = useState(null);
  const [reviewError, setReviewError] = useState('');

  const setMode = (mode) => {
    setViewMode(mode);
    localStorage.setItem('week-view-mode', mode);
  };

  const toggleExpanded = (day) => {
    setExpandedDays(prev => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day); else next.add(day);
      return next;
    });
  };

  const fetchReview = async () => {
    setReviewLoading(true);
    setReviewError('');
    setReviewResult(null);
    try {
      // Build a summary of the week
      const summary = DAYS.map(day => {
        const slots = week[day] || {};
        const meals = MEAL_SLOTS.map(slot => {
          const s = slots[slot];
          if (!s) return null;
          if (s.isSkipped) return `${slot}: eating out`;
          if (s.isLeftover) return `${slot}: leftovers`;
          const r = recipes.find(r => r.id === s.recipeId);
          return r ? `${slot}: ${r.name}${r.tags ? ' [' + r.tags.join(', ') + ']' : ''}` : null;
        }).filter(Boolean);
        return meals.length === 0 ? `${day}: nothing planned` : `${day}: ${meals.join(' | ')}`;
      }).join('\n');

      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 600,
          system: 'You review weekly meal plans helpfully. Be warm and conversational, not preachy. Flag genuine balance issues, repetition, missing protein/veg, but always supportive. No moralising. Return ONLY JSON.',
          messages: [{
            role: 'user',
            content: `Review this week's meal plan and give friendly, concrete feedback:

${summary}
${tasteBlock(recipes)}
Look for: repetition (same dish or cuisine too often), nutritional gaps (no veg, no fish all week, all heavy dinners), pacing issues (3 elaborate weekend dinners back to back), opportunities (a slot that could use a quick win). Be specific — name dishes.

Return ONLY JSON:
{
  "overall": "1-sentence vibe check",
  "observations": ["short specific note", "short specific note", "short specific note"],
  "suggestions": ["actionable swap or addition", "actionable swap or addition"]
}

Keep observations and suggestions to 2-4 items each. Be kind. If everything looks great, say so.`
          }],
        }),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('parse error');
      setReviewResult(JSON.parse(match[0]));
    } catch (e) {
      setReviewError(`Couldn't review: ${e.message}`);
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="mp-week">
      <div className="mp-week-mode-toggle">
        <button className={`mp-week-mode-btn ${viewMode === 'expanded' ? 'mp-week-mode-on' : ''}`} onClick={() => setMode('expanded')}>Expanded</button>
        <button className={`mp-week-mode-btn ${viewMode === 'compact' ? 'mp-week-mode-on' : ''}`} onClick={() => setMode('compact')}>Compact</button>
      </div>

      <div className="mp-week-actions">
        <button className="mp-week-action-btn" onClick={onOpenTemplates}>
          <Bookmark size={13} /> Templates
        </button>
        <button className="mp-week-action-btn" onClick={onOpenTimeline}>
          <Clock size={13} /> Timeline
        </button>
        <button className="mp-week-action-btn" onClick={fetchReview} disabled={reviewLoading}>
          {reviewLoading ? <><RefreshCw size={13} className="mp-sync-spin" /> reviewing</> : <><Sparkles size={13} /> AI review</>}
        </button>
        <ShareButton
          className="mp-week-action-btn"
          size={13}
          label="Share"
          title="This week's meals"
          buildText={() => {
            const lines = ['This week'];
            DAYS.forEach(day => {
              const slots = week[day] || {};
              const meals = MEAL_SLOTS.map(slotId => {
                const s = slots[slotId];
                if (!s) return null;
                return `${SLOT_TIMES[slotId].label}: ${describeSlot(s, recipes).text}`;
              }).filter(Boolean);
              if (meals.length) lines.push('', DAY_LONG[day].toUpperCase(), ...meals.map(m => `• ${m}`));
            });
            return lines.length > 1 ? lines.join('\n') : 'Nothing planned this week yet.';
          }}
        />
      </div>

      {reviewResult && (
        <div className="mp-week-review">
          <div className="mp-week-review-head">
            <h3 className="mp-aisle-label">Week review</h3>
            <button className="mp-back" style={{padding:6}} onClick={() => setReviewResult(null)}><X size={16} /></button>
          </div>
          <p style={{fontSize:14, color:'var(--ink)', margin:'8px 0', lineHeight:1.5}}>{reviewResult.overall}</p>
          {reviewResult.observations?.length > 0 && (
            <>
              <div className="mp-tiny" style={{textTransform:'uppercase', letterSpacing:'0.06em', marginTop:10, color:'var(--ink-3)'}}>Observations</div>
              <ul className="mp-health-factors">
                {reviewResult.observations.map((o, i) => <li key={i}>{o}</li>)}
              </ul>
            </>
          )}
          {reviewResult.suggestions?.length > 0 && (
            <>
              <div className="mp-tiny" style={{textTransform:'uppercase', letterSpacing:'0.06em', marginTop:10, color:'var(--ink-3)'}}>Suggestions</div>
              <ul className="mp-health-factors">
                {reviewResult.suggestions.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
      {reviewError && <div className="mp-tiny" style={{color:'var(--danger)', padding:'8px 16px'}}>{reviewError}</div>}

      {DAYS.map((day, dayIdx) => {
        const daySlots = week[day] || emptyDaySlots();
        const slotsPlanned = MEAL_SLOTS.filter(s => daySlots[s] && !daySlots[s].isLeftover && !daySlots[s].isSkipped).length;
        const slotsSkipped = MEAL_SLOTS.filter(s => daySlots[s]?.isSkipped).length;
        const isToday = dayIdx === todayIdx;
        const isExpanded = viewMode === 'expanded' || expandedDays.has(day);

        // Compact summary text
        const plannedNames = MEAL_SLOTS
          .filter(s => daySlots[s] && !daySlots[s].isLeftover && !daySlots[s].isSkipped)
          .map(s => recipes.find(r => r.id === daySlots[s].recipeId)?.name)
          .filter(Boolean)
          .slice(0, 2);

        return (
          <div key={day} className={`mp-week-daycard ${isToday ? 'mp-week-daycard-today' : ''}`}>
            <div
              className="mp-week-daycard-head"
              onClick={viewMode === 'compact' ? () => toggleExpanded(day) : undefined}
              style={viewMode === 'compact' ? { cursor: 'pointer' } : {}}
            >
              <div className="mp-display mp-week-daylabel">
                {DAY_LONG[day]}
                {isToday && <span className="mp-today-pill">today</span>}
              </div>
              <div style={{display:'flex', alignItems:'center', gap:8}}>
                {slotsPlanned > 0 && <div className="mp-week-meal-count">{slotsPlanned} {slotsPlanned === 1 ? 'meal' : 'meals'}</div>}
                {viewMode === 'compact' && (
                  <ChevronDown size={16} style={{ color: 'var(--ink-3)', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
                )}
              </div>
            </div>

            {/* Compact summary line shown when collapsed */}
            {viewMode === 'compact' && !isExpanded && (
              <div className="mp-week-compact-summary">
                {plannedNames.length > 0
                  ? <>{plannedNames.join(' · ')}{slotsPlanned > plannedNames.length && <span> · +{slotsPlanned - plannedNames.length} more</span>}</>
                  : <span style={{color:'var(--ink-3)', fontStyle:'italic'}}>Nothing planned</span>}
                {slotsSkipped > 0 && <span style={{color:'var(--ink-3)'}}> · {slotsSkipped} out</span>}
              </div>
            )}

            {isExpanded && (
              <div className="mp-meal-slots">
                {MEAL_TYPES.map(mt => {
                  const slot = daySlots[mt.id];
                  const recipe = (slot && !slot.isLeftover && !slot.isSkipped) ? recipes.find(r => r.id === slot.recipeId) : null;
                  const isLeftover = slot?.isLeftover;
                  const isSkipped = slot?.isSkipped;
                  const canLeftover = recipe?.makesLeftovers && dayIdx < 6 && !daySlots[mt.id]?.isLeftover && !week[DAYS[dayIdx + 1]]?.[mt.id];
                  return (
                    <div key={mt.id} className={`mp-meal-slot ${recipe ? 'mp-meal-slot-filled' : isLeftover ? 'mp-meal-slot-leftover' : isSkipped ? 'mp-meal-slot-skipped' : 'mp-meal-slot-empty'}`}>
                      <div className="mp-meal-slot-label">
                        <span className="mp-meal-slot-emoji">{mt.emoji}</span>
                        <span className="mp-meal-slot-type">{mt.label}</span>
                      </div>
                      {recipe ? (
                        <div className="mp-meal-slot-body" onClick={() => onOpen(recipe.id)}>
                          <div className="mp-meal-slot-name">{recipe.name}</div>
                          <div className="mp-meal-slot-meta">
                            serves {slot.servings}
                            {canLeftover && (
                              <button
                                className="mp-leftover-btn"
                                onClick={(e) => { e.stopPropagation(); onMarkLeftover(day, mt.id); }}
                                title="Mark tomorrow's same slot as leftovers"
                              >
                                <Repeat2 size={10} /> tomorrow?
                              </button>
                            )}
                          </div>
                        </div>
                      ) : isLeftover ? (
                        <div className="mp-meal-slot-body">
                          <div className="mp-meal-slot-leftover-text">
                            <Repeat2 size={11} /> Leftovers from {DAY_LONG[slot.fromDay]} ({slot.recipeName})
                          </div>
                        </div>
                      ) : isSkipped ? (
                        <div className="mp-meal-slot-body">
                          <div className="mp-meal-slot-skipped-text">
                            <UtensilsCrossed size={11} /> Eating out
                          </div>
                        </div>
                      ) : (
                        <div className="mp-meal-slot-body">
                          <button className="mp-meal-slot-skip-link" onClick={() => onMarkSkipped(day, mt.id)} title="Mark as eating out">
                            <span className="mp-meal-slot-empty-text">— skip</span>
                          </button>
                        </div>
                      )}
                      {(recipe || isLeftover || isSkipped) && (
                        <button className="mp-meal-slot-remove" onClick={(e) => { e.stopPropagation(); onUnassign(day, mt.id); }} aria-label="Remove">
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <div className="mp-hint">Open a recipe → choose meal slot + days. Tap <Shuffle size={12} style={{verticalAlign:'-2px'}} /> to fill empty slots randomly.</div>
    </div>
  );
}

function ShoppingTab({ data, onToggleCheck, onReorderAisles, onAddCustom, onDeleteCustom, onClearChecks, syncStatus, hasSupabase, lastSyncedAt, onForceSync, onOpenTools }) {
  const [reordering, setReordering] = useState(false);
  const [quickAddValue, setQuickAddValue] = useState('');
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceParsing, setVoiceParsing] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [showCompleted, setShowCompleted] = useState(false);
  const [manualAisle, setManualAisle] = useState(null);
  const showEmoji = data.showShoppingEmoji !== false;
  const aisleOrder = data.aisleOrder || AISLES.map(a => a.id);
  const customItems = data.customShoppingItems || [];

  // Returns: { aisleId: [ {canon, name, aisle, units: [{key,amount,unit,recipes}], isCustom?} ] }
  const byAisle = useMemo(() => {
    const recipeBased = aggregateShoppingList(data.week, data.recipes, data.pantry);
    // Add custom items as their own single-unit "groups"
    customItems.forEach(item => {
      if (!recipeBased[item.aisle]) recipeBased[item.aisle] = [];
      recipeBased[item.aisle].push({
        canon: item.id, // unique key for custom items
        name: item.name,
        aisle: item.aisle,
        isCustom: true,
        units: [{
          key: item.id,
          amount: item.amount ? Number(item.amount) : null,
          unit: item.unit || '',
          recipes: ['added by you'],
        }],
      });
    });
    Object.values(recipeBased).forEach(arr => arr.sort((a, b) => a.name.localeCompare(b.name)));
    return recipeBased;
  }, [data.week, data.recipes, data.pantry, customItems]);

  // A "group" is checked when all its units are checked.
  const isGroupChecked = (group) => group.units.every(u => data.shoppingChecked.includes(u.key));

  // Split into pending vs completed groups for display
  const pending = {};
  const completed = [];
  for (const aisle of aisleOrder) {
    const arr = byAisle[aisle] || [];
    arr.forEach(group => {
      if (isGroupChecked(group)) {
        completed.push(group);
      } else {
        if (!pending[aisle]) pending[aisle] = [];
        pending[aisle].push(group);
      }
    });
  }

  const totalPending = Object.values(pending).reduce((s, arr) => s + arr.length, 0);
  const totalCompleted = completed.length;
  const totalItems = totalPending + totalCompleted;

  const moveAisle = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= aisleOrder.length) return;
    const next = [...aisleOrder];
    [next[i], next[j]] = [next[j], next[i]];
    onReorderAisles(next);
  };

  // Voice entry — uses Web Speech API to transcribe, then AI parses items.
  const startVoiceEntry = () => {
    setVoiceError('');
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError("Voice isn't supported on this device. Try Chrome on desktop, or Safari on iOS.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-GB';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setVoiceListening(true);
    recognition.onerror = (e) => {
      setVoiceListening(false);
      setVoiceError(e.error === 'no-speech' ? "Didn't catch that — try again?" : `Voice error: ${e.error}`);
    };
    recognition.onend = () => setVoiceListening(false);
    recognition.onresult = async (event) => {
      const transcript = event.results[0][0].transcript;
      setVoiceListening(false);
      if (!transcript?.trim()) return;
      await parseVoiceTranscript(transcript);
    };
    try {
      recognition.start();
    } catch (e) {
      setVoiceListening(false);
      setVoiceError(`Couldn't start: ${e.message}`);
    }
  };

  const parseVoiceTranscript = async (transcript) => {
    setVoiceParsing(true);
    setVoiceError('');
    try {
      const aisleList = AISLES.map(a => a.id).join(', ');
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 500,
          system: `You parse spoken shopping lists into structured items. Each item gets: name (singular, lowercased, no quantifiers), amount (number or null), unit (g/kg/ml/l/pints/loaves/etc or empty), aisle (one of: ${aisleList}). Return ONLY a JSON array.`,
          messages: [{
            role: 'user',
            content: `Parse this spoken shopping list into items: "${transcript}"

Examples:
"two pints of milk, sourdough, dishwasher tablets" →
[
  {"name":"milk","amount":2,"unit":"pints","aisle":"dairy"},
  {"name":"sourdough","amount":1,"unit":"loaf","aisle":"bakery"},
  {"name":"dishwasher tablets","amount":1,"unit":"","aisle":"household"}
]

Return ONLY the JSON array.`
          }],
        }),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error('Could not parse');
      const items = JSON.parse(match[0]);
      if (!Array.isArray(items) || items.length === 0) throw new Error('No items detected');
      items.forEach(item => {
        if (item.name) {
          onAddCustom({
            name: item.name,
            amount: item.amount || '',
            unit: item.unit || '',
            aisle: item.aisle || 'other',
          });
        }
      });
      setVoiceError(`✓ Added ${items.length} item${items.length === 1 ? '' : 's'} from "${transcript}"`);
      // Clear success message after 4 seconds
      setTimeout(() => setVoiceError(''), 4000);
    } catch (e) {
      setVoiceError(`Couldn't parse: ${e.message}`);
    } finally {
      setVoiceParsing(false);
    }
  };

  const submitQuickAdd = () => {
    const name = quickAddValue.trim();
    if (!name) return;
    onAddCustom({ name, amount: '', unit: '', aisle: 'other' });
    setQuickAddValue('');
  };

  // Toggle all units in a group at once
  const toggleGroup = (group) => {
    const allChecked = isGroupChecked(group);
    group.units.forEach(u => {
      const isOn = data.shoppingChecked.includes(u.key);
      // If not all checked, only check the unchecked ones. If all checked, uncheck all.
      if (allChecked) { onToggleCheck(u.key); }
      else if (!isOn) { onToggleCheck(u.key); }
    });
  };

  if (reordering) {
    return (
      <div className="mp-shopping mp-shop-reorder">
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1rem'}}>
          <div className="mp-shopping-meta">Tap arrows to match your store</div>
          <button className="mp-btn mp-btn-primary mp-btn-small" style={{flex:0}} onClick={() => setReordering(false)}>Done</button>
        </div>
        <div className="mp-aisle-order-list">
          {aisleOrder.map((id, i) => {
            const aisle = AISLES.find(a => a.id === id);
            const count = byAisle[id]?.length || 0;
            return (
              <div key={id} className="mp-aisle-order-row">
                <GripVertical size={16} style={{color:'var(--ink-3)', flexShrink:0}} />
                <span className="mp-aisle-order-label">
                  {aisle?.label}
                  {count > 0 && <span className="mp-aisle-order-count">{count}</span>}
                </span>
                <div className="mp-aisle-order-btns">
                  <button onClick={() => moveAisle(i, -1)} disabled={i === 0}><ChevronUp size={16} /></button>
                  <button onClick={() => moveAisle(i, 1)} disabled={i === aisleOrder.length - 1}><ChevronDown size={16} /></button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const routeAisles = aisleOrder
    .map(id => AISLES.find(a => a.id === id))
    .filter(a => a && byAisle[a.id]?.length);

  const firstPendingId = routeAisles.find(a => pending[a.id]?.length)?.id || null;
  const currentAisleId = (manualAisle && pending[manualAisle]?.length) ? manualAisle : firstPendingId;
  const currentAisle = routeAisles.find(a => a.id === currentAisleId) || null;
  const currentIdx = routeAisles.findIndex(a => a.id === currentAisleId);

  const upcomingAisles = [];
  if (currentIdx >= 0) {
    for (let i = 1; i <= routeAisles.length && upcomingAisles.length < 2; i++) {
      const a = routeAisles[(currentIdx + i) % routeAisles.length];
      if (a && pending[a.id]?.length) upcomingAisles.push(a);
    }
  }
  const nextAisle = upcomingAisles[0] || null;

  const shopPct = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 100;
  const shopHeadline = totalItems === 0
    ? 'Empty list'
    : totalPending === 0
      ? 'All done'
      : `${totalPending} to get${currentAisle ? ` — you're in ${currentAisle.label}` : ''}`;

  // Aisle-grouped plain text of unchecked items, in store-route order —
  // clean enough to paste into a supermarket app's search box.
  const buildShoppingText = () => {
    const lines = [`Shopping — ${totalPending} to get`];
    routeAisles.forEach(aisle => {
      const items = pending[aisle.id];
      if (!items?.length) return;
      lines.push('', aisle.label.toUpperCase());
      items.forEach(g => {
        const qty = g.units
          .map(u => u.amount ? formatAmount(u.amount, u.unit) : (u.unit || ''))
          .filter(Boolean).join(' + ');
        lines.push(`• ${g.name}${qty ? ` — ${qty}` : ''}`);
      });
    });
    return lines.join('\n');
  };

  return (
    <div className="mp-shopping-ember">
      <div className="mp-shop-sticky">
        <div className="mp-shop-title-row">
          <h1 className="mp-display mp-title">Shopping</h1>
          <div className="mp-header-actions">
            <SyncDot status={syncStatus} hasSupabase={hasSupabase} lastSyncedAt={lastSyncedAt} onForceSync={onForceSync} />
            {totalPending > 0 && <ShareButton title="Shopping list" buildText={buildShoppingText} />}
            <button className="mp-icon-btn" onClick={() => setReordering(true)} title="Arrange aisles"><GripVertical size={18} /></button>
            <button className="mp-icon-btn" onClick={onOpenTools} title="Tools"><SlidersHorizontal size={18} /></button>
          </div>
        </div>
        <div className="mp-shop-headline-row">
          <span className="mp-shop-headline">{shopHeadline}</span>
          <span className="mp-shop-count">{totalCompleted} / {totalItems}</span>
        </div>
        <div className="mp-shopping-progress-track"><div className="mp-shopping-progress-fill" style={{ width: `${shopPct}%` }} /></div>
      </div>

      <div className="mp-shop-body">
        <div className="mp-shop-quickadd">
          <input
            className="mp-shop-quickadd-input"
            placeholder="Add — e.g. bin bags, oat milk…"
            value={quickAddValue}
            onChange={e => setQuickAddValue(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && submitQuickAdd()}
          />
          <button className={`mp-icon-btn ${voiceListening ? 'mp-voice-active' : ''}`} onClick={startVoiceEntry} disabled={voiceParsing} title="Voice add">
            {voiceParsing ? <RefreshCw size={16} className="mp-sync-spin" /> : <Mic size={16} />}
          </button>
          <button className="mp-shop-quickadd-btn" onClick={submitQuickAdd} disabled={!quickAddValue.trim()} aria-label="Add item"><Plus size={20} /></button>
        </div>

        {(voiceListening || voiceError) && (
          <div className={`mp-voice-status ${voiceError.startsWith('✓') ? 'mp-voice-ok' : ''}`}>
            {voiceListening ? <><Mic size={14} /> Listening… speak your items</> : voiceError}
          </div>
        )}

        {routeAisles.length > 0 && (
          <div className="mp-route-strip">
            {routeAisles.map(aisle => {
              const isDone = !(pending[aisle.id]?.length);
              const isCurrent = aisle.id === currentAisleId;
              return (
                <button
                  key={aisle.id}
                  className="mp-route-seg"
                  title={aisle.label}
                  onClick={() => setManualAisle(aisle.id)}
                >
                  <span className={`mp-route-bar ${isDone ? 'mp-route-bar-done' : isCurrent ? 'mp-route-bar-current' : ''}`} />
                  <span className={`mp-route-label ${isDone ? 'mp-route-label-done' : isCurrent ? 'mp-route-label-current' : ''}`}>
                    {aisle.label}{isDone ? ' ✓' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {currentAisle && pending[currentAisle.id]?.length > 0 && (
          <div className="mp-current-aisle-card">
            <div className="mp-current-aisle-head">
              <span className="mp-current-aisle-overline">You're in · {currentAisle.label}</span>
              <span className="mp-current-aisle-count">{pending[currentAisle.id].length}</span>
            </div>
            <div className="mp-tile-grid">
              {pending[currentAisle.id].map(group => {
                const recipeCount = group.isCustom ? 0 : new Set(group.units.flatMap(u => u.recipes)).size;
                const qtyLabel = group.units.length > 1
                  ? group.units.map(u => u.amount ? formatAmount(u.amount, u.unit) : (u.unit || '')).filter(Boolean).join(' + ')
                  : (group.units[0].amount ? formatAmount(group.units[0].amount, group.units[0].unit) : (group.units[0].unit || ''));
                return (
                  <button key={group.canon} className="mp-tile" onClick={() => toggleGroup(group)}>
                    {group.isCustom && (
                      <span className="mp-tile-del" onClick={(e) => { e.stopPropagation(); onDeleteCustom(group.units[0].key); }}><X size={11} /></span>
                    )}
                    {showEmoji && <span className="mp-tile-emoji">{getIngredientEmoji(group.name)}</span>}
                    <span className="mp-tile-name">{group.name}</span>
                    {qtyLabel && <span className="mp-tile-qty">{qtyLabel}</span>}
                    {recipeCount > 1 && <span className="mp-tile-badge" title="Merged from multiple recipes">×{recipeCount}</span>}
                  </button>
                );
              })}
            </div>
            {nextAisle && (
              <button className="mp-current-aisle-next" onClick={() => setManualAisle(nextAisle.id)}>
                Done here — next: {nextAisle.label} →
              </button>
            )}
          </div>
        )}

        {upcomingAisles.length > 0 && (
          <>
            <div className="mp-upnext-label">Up next</div>
            <div className="mp-upnext-list">
              {upcomingAisles.map(aisle => (
                <div key={aisle.id} className="mp-upnext-row">
                  <span className="mp-upnext-text">
                    <span className="mp-upnext-name">{aisle.label}</span>
                    <span className="mp-upnext-items">{pending[aisle.id].map(g => g.name).join(', ')}</span>
                  </span>
                  <span className="mp-upnext-count">{pending[aisle.id].length}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {totalItems === 0 && (
          <div className="mp-empty" style={{ padding: '2rem 1rem' }}>
            <div className="mp-display mp-empty-title">Empty basket.</div>
            <p className="mp-empty-text">Plan some meals or add a household item above.</p>
          </div>
        )}

        {totalItems > 0 && totalPending === 0 && (
          <div className="mp-shop-alldone">
            <div className="mp-shop-alldone-title">All done.</div>
            <div className="mp-shop-alldone-sub">Everything's ticked — nice work.</div>
          </div>
        )}

        {totalCompleted > 0 && (
          <div className="mp-basket-section">
            <div className="mp-basket-toprow">
              <button className="mp-basket-toggle" onClick={() => setShowCompleted(s => !s)}>
                <ChevronDown size={14} style={{ transform: showCompleted ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform .2s' }} />
                {showCompleted ? 'Hide' : 'Show'} {totalCompleted} in the basket
              </button>
              <button className="mp-basket-untick" onClick={onClearChecks}>Un-tick all</button>
            </div>
            {showCompleted && (
              <div className="mp-basket-list">
                {completed.map(group => (
                  <button key={group.canon} className="mp-basket-row" onClick={() => toggleGroup(group)}>
                    <span className="mp-basket-check"><Check size={14} /></span>
                    <span className="mp-basket-name">{group.name}{group.isCustom && <span className="mp-custom-pill">custom</span>}</span>
                    <span className="mp-basket-qty">{group.units[0].amount ? formatAmount(group.units[0].amount, group.units[0].unit) : ''}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function PantryTab({ recipes, pantry, onToggle, onOpenRecipe, onInventOpen, onFridgeOpen }) {
  const known = useMemo(() => allIngredientNames(recipes), [recipes]);
  const [showAll, setShowAll] = useState(false);

  // Suggest recipes based on pantry match
  const suggestions = useMemo(() => {
    if (!pantry.length) return [];
    const pantrySet = new Set(pantry.map(p => p.toLowerCase()));
    return recipes.map(r => {
      const total = r.ingredients.length;
      const have = r.ingredients.filter(i => pantrySet.has(i.name.toLowerCase())).length;
      const missing = r.ingredients.filter(i => !pantrySet.has(i.name.toLowerCase()));
      return { recipe: r, have, total, pct: total > 0 ? have / total : 0, missing };
    })
    .filter(s => s.pct >= 0.5)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 6);
  }, [recipes, pantry]);

  const commonNotYet = COMMON_PANTRY.filter(p => !pantry.includes(p));
  return (
    <div className="mp-pantry">
      <p className="mp-pantry-blurb">Mark what you already keep at home. Anything ticked is hidden from your shopping list.</p>

      <button className="mp-invent-btn" onClick={onInventOpen} disabled={pantry.length === 0}>
        <Sparkles size={16} />
        <div style={{flex:1, textAlign:'left'}}>
          <div style={{fontWeight:500, fontSize:14}}>Invent a recipe with what I have</div>
          <div style={{fontSize:11, opacity:0.7, marginTop:2}}>
            {pantry.length === 0 ? 'Add some pantry items first' : `Claude will suggest dishes using your ${pantry.length} items`}
          </div>
        </div>
        <ChevronRight size={16} />
      </button>

      <button className="mp-invent-btn" onClick={onFridgeOpen}>
        <Camera size={16} />
        <div style={{flex:1, textAlign:'left'}}>
          <div style={{fontWeight:500, fontSize:14}}>Snap your fridge</div>
          <div style={{fontSize:11, opacity:0.7, marginTop:2}}>
            Take a photo — Claude will identify what's in it and add to your pantry
          </div>
        </div>
        <ChevronRight size={16} />
      </button>

      {suggestions.length > 0 && (
        <section className="mp-pantry-section">
          <div className="mp-pantry-section-head">
            <h3 className="mp-aisle-label">What can I make?</h3>
            <span className="mp-tiny">from your existing recipes</span>
          </div>
          <div className="mp-suggestions">
            {suggestions.map(s => (
              <div key={s.recipe.id} className="mp-suggestion" onClick={() => onOpenRecipe(s.recipe.id)}>
                <div className="mp-suggestion-bar">
                  <div className="mp-suggestion-bar-fill" style={{ width: `${Math.round(s.pct * 100)}%` }} />
                </div>
                <div className="mp-suggestion-body">
                  <div className="mp-suggestion-name">{s.recipe.name}</div>
                  <div className="mp-suggestion-meta">
                    {s.have} of {s.total} ingredients
                    {s.missing.length > 0 && s.missing.length <= 3 && (
                      <span> · need {s.missing.map(m => m.name).join(', ')}</span>
                    )}
                    {s.missing.length > 3 && <span> · need {s.missing.length} more</span>}
                  </div>
                </div>
                <ChevronRight size={16} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
              </div>
            ))}
          </div>
        </section>
      )}

      {commonNotYet.length > 0 && (
        <div className="mp-pantry-quick">
          <div className="mp-pantry-quick-label">Quick add:</div>
          <div className="mp-tag-row">{commonNotYet.map(name => <button key={name} className="mp-tag mp-tag-btn" onClick={() => onToggle(name)}>+ {name}</button>)}</div>
        </div>
      )}
      {pantry.length > 0 && (
        <section className="mp-pantry-section">
          <h3 className="mp-aisle-label">In my pantry</h3>
          <div className="mp-tag-row">{pantry.map(name => <button key={name} className="mp-pantry-pill mp-pantry-pill-on" onClick={() => onToggle(name)}>{name} <X size={12} /></button>)}</div>
        </section>
      )}
      <section className="mp-pantry-section">
        <div className="mp-pantry-section-head">
          <h3 className="mp-aisle-label">From your recipes</h3>
          <button className="mp-link" onClick={() => setShowAll(s => !s)}>{showAll ? 'show less' : 'show all'}</button>
        </div>
        <div className="mp-tag-row">
          {(showAll ? known : known.slice(0, 18)).map(name => (
            <button key={name} className={`mp-pantry-pill ${pantry.includes(name) ? 'mp-pantry-pill-on' : ''}`} onClick={() => onToggle(name)}>{name}</button>
          ))}
          {!showAll && known.length > 18 && <button className="mp-pantry-pill mp-pantry-pill-more" onClick={() => setShowAll(true)}>+{known.length - 18} more</button>}
        </div>
      </section>
    </div>
  );
}

function RecipeDetailSheet({ recipe, week, isFav, defaultServings, onClose, onToggleFav, onEdit, onDelete, onAssignDay, onUnassignDay, onStartCook, onNutritionUpdate, onHealthScoreUpdate, onSaveSwapped }) {
  const [servings, setServings] = useState(defaultServings || recipe.servings);
  const [mealSlot, setMealSlot] = useState(recipe.mealType || 'dinner');
  const [nutritionLoading, setNutritionLoading] = useState(false);
  const [nutritionError, setNutritionError] = useState('');
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState('');
  const [swapOpen, setSwapOpen] = useState(false);
  const [swapDiet, setSwapDiet] = useState('low-carb');
  const [swapLoading, setSwapLoading] = useState(false);
  const [swapResult, setSwapResult] = useState(null);
  const [swapError, setSwapError] = useState('');

  const fetchHealthScore = async () => {
    setHealthLoading(true);
    setHealthError('');
    try {
      const ingredientList = recipe.ingredients.map(i => `${i.amount}${i.unit ? ' ' + i.unit : ''} ${i.name}`).join('\n');
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 250,
          system: 'You score recipes for nutritional balance. Be neutral and informational — never moralising or shaming. Return ONLY JSON.',
          messages: [{
            role: 'user',
            content: `Rate this recipe 1-10 for nutritional balance (10 = exceptionally well-balanced; 1 = highly processed or imbalanced). Consider: macro balance, fibre, vegetables, processing level, micronutrient diversity. Return JSON only:
{"score": 7, "factors": ["high in fibre", "good vegetable content", "balanced macros"]}

Recipe: ${recipe.name}
Serves ${recipe.servings}

Ingredients:
${ingredientList}

Notes: ${recipe.notes || 'none'}

Be factual, not judgmental. List 3 strongest positive AND/OR notable factors. No "should" or "shouldn't" language.`
          }],
        }),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('parse error');
      const result = JSON.parse(match[0]);
      onHealthScoreUpdate(recipe.id, result);
    } catch (e) {
      setHealthError(`Couldn't score: ${e.message}`);
    } finally {
      setHealthLoading(false);
    }
  };

  const fetchSwap = async () => {
    setSwapLoading(true);
    setSwapError('');
    setSwapResult(null);
    try {
      const ingredientList = recipe.ingredients.map(i => `${i.amount}${i.unit ? ' ' + i.unit : ''} ${i.name}${i.aisle ? ' (' + i.aisle + ')' : ''}`).join('\n');
      const stepsList = (recipe.steps || []).map((s, i) => `${i + 1}. ${s}`).join('\n');
      const prompt = `Rewrite this recipe to be ${swapDiet}. Keep the dish identity and cooking method. Swap ingredients minimally — only what's needed to achieve the diet. Adjust steps if cooking technique changes. Keep the result delicious — don't water it down.

Original: ${recipe.name}
Serves ${recipe.servings}, ${recipe.time || 'unknown time'}

Ingredients:
${ingredientList}

Steps:
${stepsList}

Return ONLY a JSON object with the modified recipe. No markdown, no preamble:
{
  "name": "Modified Recipe Name (${swapDiet})",
  "notes": "explain what changed and why",
  "ingredients": [{"name": "...", "amount": 0, "unit": "...", "aisle": "..."}],
  "steps": ["...", "..."]
}`;
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 3500,
          system: `You adapt recipes for dietary requirements while preserving deliciousness. Return ONLY valid JSON.`,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('parse error');
      setSwapResult(JSON.parse(match[0]));
    } catch (e) {
      setSwapError(`Couldn't swap: ${e.message}`);
    } finally {
      setSwapLoading(false);
    }
  };

  const fetchNutrition = async () => {
    setNutritionLoading(true);
    setNutritionError('');
    try {
      const ingredientList = recipe.ingredients.map(i => `${i.amount}${i.unit ? ' ' + i.unit : ''} ${i.name}`).join('\n');
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 500,
          system: 'You estimate nutrition for recipes. Return ONLY a JSON object — no markdown.',
          messages: [{
            role: 'user',
            content: `Estimate nutrition per serving for this recipe (serves ${recipe.servings}):

${recipe.name}

Ingredients:
${ingredientList}

Return ONLY this JSON:
{"calories": 0, "protein": 0, "carbs": 0, "fat": 0, "fibre": 0}

All values per ONE serving. Numbers only, no units, rounded to whole numbers. Best estimate.`
          }],
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('Could not parse nutrition data');
      const nutrition = JSON.parse(match[0]);
      onNutritionUpdate(recipe.id, nutrition);
    } catch (e) {
      setNutritionError(`Couldn't estimate: ${e.message}`);
    } finally {
      setNutritionLoading(false);
    }
  };
  const factor = servings / recipe.servings;
  const hasSteps = recipe.steps?.length > 0;

  // Find all places this recipe is assigned (any day, any meal slot)
  const assignedSlots = [];
  DAYS.forEach(day => {
    MEAL_SLOTS.forEach(slotKey => {
      if (week[day]?.[slotKey]?.recipeId === recipe.id) {
        assignedSlots.push({ day, mealSlot: slotKey });
      }
    });
  });

  const mealSlotLabel = MEAL_TYPES.find(m => m.id === mealSlot);

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom mp-detail-sheet" onClick={e => e.stopPropagation()}>
        <div className={`mp-detail-photo ${!recipe.photo ? 'mp-photo-stripe' : ''}`} style={recipe.photo ? { backgroundImage: `url(${recipe.photo})` } : undefined}>
          {!recipe.photo && <span className="mp-photo-stripe-label">dish photo</span>}
          <span className="mp-detail-photo-scrim" />
          <button className="mp-detail-photo-btn mp-detail-edit-btn" onClick={onEdit} aria-label="Edit recipe" title="Edit recipe"><Edit3 size={16} /></button>
          <button className="mp-detail-photo-btn mp-detail-close-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
          <span className="mp-detail-photo-title">{recipe.name}</span>
        </div>

        <div className="mp-sheet-body">
          <div className="mp-detail-toprow">
            <div className="mp-meta">{recipe.cuisine || 'Recipe'} · {recipe.time || `serves ${recipe.servings}`}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <ShareButton
                title={recipe.name}
                size={16}
                className="mp-fav-btn"
                buildText={() => [
                  recipe.name,
                  [recipe.cuisine, recipe.time, `serves ${servings}`].filter(Boolean).join(' · '),
                  '',
                  'INGREDIENTS',
                  ...recipe.ingredients.map(ing => `• ${ing.amount ? formatAmount(ing.amount * factor, ing.unit) + ' ' : ''}${ing.name}`),
                  ...(recipe.steps?.length ? ['', 'METHOD', ...recipe.steps.map((s, i) => `${i + 1}. ${s}`)] : []),
                ].join('\n')}
              />
              <button className={`mp-fav-btn ${isFav ? 'mp-fav-on' : ''}`} onClick={onToggleFav} aria-label={isFav ? 'Unfavourite' : 'Favourite'}>
                <Star size={18} fill={isFav ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          {recipe.tags?.length > 0 && <div className="mp-tag-row mp-tag-row-spacious">{recipe.tags.map(t => <span key={t} className="mp-tag">{t}</span>)}</div>}

          <button
            className={`mp-cook-btn ${!hasSteps ? 'mp-cook-btn-dim' : ''}`}
            onClick={hasSteps ? onStartCook : undefined}
            title={hasSteps ? 'Start cook mode' : 'Add steps to use cook mode'}
          >
            <UtensilsCrossed size={18} />
            <span>{hasSteps ? `Cook Mode · ${recipe.steps.length} steps` : 'Cook Mode — add steps to enable'}</span>
            {hasSteps && <ChevronRight size={16} style={{marginLeft:'auto'}} />}
          </button>

          <section className="mp-sheet-section">
            <h3 className="mp-aisle-label">Servings</h3>
            <ServingsStepper value={servings} onChange={setServings} />
            {servings !== recipe.servings && <div className="mp-tiny">scaled from {recipe.servings}</div>}
          </section>

          <section className="mp-sheet-section">
            <h3 className="mp-aisle-label">Add to week</h3>
            <div className="mp-tiny" style={{marginBottom:8}}>Pick the meal slot, then tap days.</div>
            <div className="mp-tag-row" style={{marginBottom:14}}>
              {MEAL_TYPES.map(mt => (
                <button key={mt.id}
                  className={`mp-tag mp-tag-btn ${mealSlot === mt.id ? 'mp-tag-on' : ''}`}
                  onClick={() => setMealSlot(mt.id)}>
                  {mt.emoji} {mt.label}
                </button>
              ))}
            </div>
            <div className="mp-day-chips">
              {DAYS.map(day => {
                const slot = week[day]?.[mealSlot];
                const mine = slot?.recipeId === recipe.id;
                const otherTaken = slot && !mine;
                return (
                  <button key={day} className={`mp-day-chip ${mine ? 'mp-day-chip-on' : ''} ${otherTaken ? 'mp-day-chip-busy' : ''}`}
                    onClick={() => {
                      if (mine) { onUnassignDay(day, mealSlot); }
                      else if (otherTaken) {
                        if (window.confirm(`${DAY_LONG[day]} ${mealSlotLabel.label.toLowerCase()} already has a meal. Replace it?`)) onAssignDay(day, mealSlot, servings);
                      }
                      else { onAssignDay(day, mealSlot, servings); }
                    }}>
                    {DAY_SHORT[day]}
                  </button>
                );
              })}
            </div>
            <div className="mp-day-shortcuts">
              <button className="mp-day-shortcut-btn" onClick={() => {
                ['monday','tuesday','wednesday','thursday','friday'].forEach(d => {
                  if (!week[d]?.[mealSlot] || week[d][mealSlot].recipeId !== recipe.id) onAssignDay(d, mealSlot, servings);
                });
              }}>+ weekdays</button>
              <button className="mp-day-shortcut-btn" onClick={() => {
                ['saturday','sunday'].forEach(d => {
                  if (!week[d]?.[mealSlot] || week[d][mealSlot].recipeId !== recipe.id) onAssignDay(d, mealSlot, servings);
                });
              }}>+ weekend</button>
              <button className="mp-day-shortcut-btn" onClick={() => {
                DAYS.forEach(d => {
                  if (!week[d]?.[mealSlot] || week[d][mealSlot].recipeId !== recipe.id) onAssignDay(d, mealSlot, servings);
                });
              }}>+ all 7</button>
              <button className="mp-day-shortcut-btn mp-day-shortcut-clear" onClick={() => {
                DAYS.forEach(d => {
                  if (week[d]?.[mealSlot]?.recipeId === recipe.id) onUnassignDay(d, mealSlot);
                });
              }}>clear</button>
            </div>
            {assignedSlots.length > 0 && (
              <div className="mp-tiny" style={{marginTop:8}}>
                on {assignedSlots.map(a => `${DAY_SHORT[a.day]} ${MEAL_TYPES.find(m => m.id === a.mealSlot).label.toLowerCase()}`).join(', ')}
              </div>
            )}
          </section>

          <section className="mp-sheet-section">
            <h3 className="mp-aisle-label">Ingredients</h3>
            <ul className="mp-ing-list">
              {recipe.ingredients.map((ing, i) => (
                <li key={i} className="mp-ing-row">
                  <span className="mp-ing-amount">{formatAmount(ing.amount * factor, ing.unit)}</span>
                  <span className="mp-ing-name">{ing.name}</span>
                </li>
              ))}
            </ul>
          </section>

          {recipe.notes && <section className="mp-sheet-section"><h3 className="mp-aisle-label">Notes</h3><p className="mp-notes">{recipe.notes}</p></section>}

          <section className="mp-sheet-section">
            <div className="mp-pantry-section-head">
              <h3 className="mp-aisle-label">Nutrition <span style={{fontWeight:400, fontSize:11, color:'var(--ink-3)'}}>per serving</span></h3>
              {!recipe.nutrition && !nutritionLoading && (
                <button className="mp-ai-btn" onClick={fetchNutrition}>
                  <Activity size={11} /> estimate
                </button>
              )}
              {recipe.nutrition && !nutritionLoading && (
                <button className="mp-link" onClick={fetchNutrition}>refresh</button>
              )}
            </div>
            {nutritionLoading ? (
              <div className="mp-nutrition-loading">
                <RefreshCw size={14} className="mp-sync-spin" /> Estimating nutrition…
              </div>
            ) : recipe.nutrition ? (
              <>
                <div className="mp-nutrition-grid">
                  <div className="mp-nutrition-stat">
                    <div className="mp-nutrition-value">{recipe.nutrition.calories}</div>
                    <div className="mp-nutrition-label">kcal</div>
                  </div>
                  <div className="mp-nutrition-stat">
                    <div className="mp-nutrition-value">{recipe.nutrition.protein}g</div>
                    <div className="mp-nutrition-label">protein</div>
                  </div>
                  <div className="mp-nutrition-stat">
                    <div className="mp-nutrition-value">{recipe.nutrition.carbs}g</div>
                    <div className="mp-nutrition-label">carbs</div>
                  </div>
                  <div className="mp-nutrition-stat">
                    <div className="mp-nutrition-value">{recipe.nutrition.fat}g</div>
                    <div className="mp-nutrition-label">fat</div>
                  </div>
                </div>
                {recipe.nutrition.fibre !== undefined && (
                  <div className="mp-tiny" style={{marginTop:8, textAlign:'center'}}>{recipe.nutrition.fibre}g fibre · AI-estimated, not exact</div>
                )}
              </>
            ) : nutritionError ? (
              <div className="mp-tiny" style={{color:'var(--danger)'}}>{nutritionError}</div>
            ) : (
              <p style={{fontSize:13, color:'var(--ink-3)', fontStyle:'italic', margin:'4px 0 0'}}>
                Tap "estimate" — Claude will guess the macros from the ingredients.
              </p>
            )}
          </section>

          <section className="mp-sheet-section">
            <div className="mp-pantry-section-head">
              <h3 className="mp-aisle-label">Health Score <span style={{fontWeight:400, fontSize:11, color:'var(--ink-3)'}}>informational</span></h3>
              {!recipe.healthScore && !healthLoading && (
                <button className="mp-ai-btn" onClick={fetchHealthScore}>
                  <Sparkles size={11} /> score it
                </button>
              )}
              {recipe.healthScore && !healthLoading && (
                <button className="mp-link" onClick={fetchHealthScore}>re-score</button>
              )}
            </div>
            {healthLoading ? (
              <div className="mp-nutrition-loading">
                <RefreshCw size={14} className="mp-sync-spin" /> Scoring nutrition balance…
              </div>
            ) : recipe.healthScore ? (
              <div className="mp-health-score">
                <div className="mp-health-score-big">
                  <span className="mp-health-score-num">{recipe.healthScore.score}</span>
                  <span className="mp-health-score-out">/10</span>
                </div>
                {recipe.healthScore.factors?.length > 0 && (
                  <ul className="mp-health-factors">
                    {recipe.healthScore.factors.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                )}
                <div className="mp-tiny" style={{marginTop:8, fontStyle:'italic'}}>Just a guide — eat what makes you happy.</div>
              </div>
            ) : healthError ? (
              <div className="mp-tiny" style={{color:'var(--danger)'}}>{healthError}</div>
            ) : (
              <p style={{fontSize:13, color:'var(--ink-3)', fontStyle:'italic', margin:'4px 0 0'}}>
                A 1-10 rating of nutritional balance with notes on what's good or worth knowing. Neutral, not preachy.
              </p>
            )}
          </section>

          <section className="mp-sheet-section">
            <div className="mp-pantry-section-head">
              <h3 className="mp-aisle-label">Adapt for diet</h3>
              <button className="mp-ai-btn" onClick={() => setSwapOpen(o => !o)}>
                <Sparkles size={11} /> swap it
              </button>
            </div>
            {swapOpen && !swapResult && (
              <>
                <p style={{fontSize:13, color:'var(--ink-2)', margin:'4px 0 8px'}}>
                  Claude will rewrite this recipe to match a different diet, keeping the spirit of the dish.
                </p>
                <div className="mp-tag-row" style={{marginBottom:10}}>
                  {[
                    ['low-carb', 'Low-carb'],
                    ['veggie', 'Veggie'],
                    ['vegan', 'Vegan'],
                    ['gluten-free', 'Gluten-free'],
                    ['dairy-free', 'Dairy-free'],
                    ['high-protein', 'Higher protein'],
                  ].map(([id, label]) => (
                    <button key={id} className={`mp-tag mp-tag-btn ${swapDiet === id ? 'mp-tag-on' : ''}`} onClick={() => setSwapDiet(id)}>
                      {label}
                    </button>
                  ))}
                </div>
                <button className={`mp-btn mp-btn-primary ${swapLoading ? 'mp-btn-disabled' : ''}`} disabled={swapLoading} onClick={fetchSwap}>
                  {swapLoading ? <><RefreshCw size={14} className="mp-sync-spin" /> Adapting…</> : <>Adapt to {swapDiet}</>}
                </button>
                {swapError && <div className="mp-tiny" style={{color:'var(--danger)', marginTop:8}}>{swapError}</div>}
              </>
            )}
            {swapResult && (
              <>
                <div className="mp-invent-result">
                  <div className="mp-invent-result-name">{swapResult.name}</div>
                  {swapResult.notes && <p style={{fontSize:12, color:'var(--ink-2)', fontStyle:'italic', margin:'6px 0 8px'}}>{swapResult.notes}</p>}
                  <details>
                    <summary style={{fontSize:12, color:'var(--ink-3)', cursor:'pointer', padding:'4px 0'}}>
                      {swapResult.ingredients?.length || 0} ingredients · {swapResult.steps?.length || 0} steps
                    </summary>
                    <div style={{padding:'8px 0', fontSize:13}}>
                      <strong style={{fontSize:11, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--ink-3)'}}>Ingredients</strong>
                      <ul style={{margin:'4px 0 10px', paddingLeft:18, color:'var(--ink-2)'}}>
                        {swapResult.ingredients?.map((ing, i) => (
                          <li key={i}>{ing.amount}{ing.unit ? ' ' + ing.unit : ''} {ing.name}</li>
                        ))}
                      </ul>
                      <strong style={{fontSize:11, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--ink-3)'}}>Steps</strong>
                      <ol style={{margin:'4px 0 0', paddingLeft:18, color:'var(--ink-2)', lineHeight:1.5}}>
                        {swapResult.steps?.map((step, i) => <li key={i} style={{marginBottom:4}}>{step}</li>)}
                      </ol>
                    </div>
                  </details>
                </div>
                <div style={{display:'flex', gap:8, marginTop:10}}>
                  <button className="mp-btn mp-btn-ghost" onClick={() => { setSwapResult(null); setSwapDiet('low-carb'); }}>Try another</button>
                  <button className="mp-btn mp-btn-primary" onClick={() => {
                    onSaveSwapped({
                      ...recipe,
                      id: uid(),
                      name: swapResult.name,
                      notes: swapResult.notes || recipe.notes,
                      ingredients: swapResult.ingredients || recipe.ingredients,
                      steps: swapResult.steps || recipe.steps,
                      nutrition: undefined,
                      healthScore: undefined,
                      cookLog: [],
                      tags: [...(recipe.tags || []), swapDiet],
                    });
                    setSwapResult(null);
                    setSwapOpen(false);
                  }}>Save as new recipe</button>
                </div>
              </>
            )}
          </section>

          {recipe.cookLog?.length > 0 && (
            <section className="mp-sheet-section">
              <h3 className="mp-aisle-label">Cook history</h3>
              <div className="mp-cook-log">
                {recipe.cookLog.slice(0, 5).map((entry, i) => (
                  <div key={i} className="mp-log-entry">
                    <div className="mp-log-header">
                      <div className="mp-log-stars">
                        {[1,2,3,4,5].map(n => (
                          <Star key={n} size={13} fill={n <= entry.rating ? 'currentColor' : 'none'}
                            style={{color: n <= entry.rating ? 'var(--accent)' : 'var(--line)'}} />
                        ))}
                      </div>
                      <div className="mp-log-date">
                        {new Date(entry.date).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'})}
                      </div>
                    </div>
                    {entry.note && <div className="mp-log-note">{entry.note}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="mp-sheet-actions">
            <button className="mp-btn mp-btn-danger" onClick={onDelete}><Trash2 size={16} /> Delete recipe</button>
          </div>
        </div>

        {/* Accessible close button anchored to bottom — always thumb-reachable */}
        <div className="mp-sheet-close-footer">
          <button className="mp-sheet-close-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function CookModeView({ recipe, onClose, onLogCook, onUpdateSteps }) {
  const [step, setStep] = useState(0);
  const [showIngredients, setShowIngredients] = useState(false);
  const [activeIng, setActiveIng] = useState(null);
  const [timer, setTimer] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [logRating, setLogRating] = useState(5);
  const [logNote, setLogNote] = useState('');
  const [subResult, setSubResult] = useState(null);
  const [subLoading, setSubLoading] = useState(false);
  const [expandLoading, setExpandLoading] = useState(false);
  const [expandError, setExpandError] = useState('');
  const steps = recipe.steps || [];

  const expandSteps = async () => {
    if (!window.confirm('Use AI to rewrite the steps with more detail (temperatures, timings, sensory cues)? Your originals will be replaced.')) return;
    setExpandLoading(true);
    setExpandError('');
    try {
      const ingredientList = recipe.ingredients.map(i => `${i.amount}${i.unit ? ' ' + i.unit : ''} ${i.name}`).join('\n');
      const stepsList = steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
      const prompt = `Rewrite these cooking steps to be much more thorough and detailed. Each step should include where helpful:
- Specific temperatures (oven temp, hob heat level)
- Specific timings ("3-4 minutes" not "a while")
- Sensory cues ("until golden brown and crisp at the edges")
- Why a step matters when non-obvious ("this lets the gluten relax")
- What to do while waiting ("meanwhile, prepare the dressing")
Keep the order the same. Keep step count roughly the same — don't split steps unless the original combined two distinct phases. Use plain narrative sentences, not bullet points or sub-steps.

Recipe: ${recipe.name}
Serves ${recipe.servings}, ${recipe.time || 'unknown time'}

Ingredients:
${ingredientList}

Original steps:
${stepsList}

Return ONLY a JSON array of strings, one per step. No markdown, no preamble. Example:
["First step text here.", "Second step text here.", ...]`;

      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 3000,
          system: 'You rewrite recipe steps with more cooking detail. Return ONLY a JSON array of strings.',
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error('Could not parse response');
      const newSteps = JSON.parse(match[0]);
      if (!Array.isArray(newSteps) || newSteps.length === 0) throw new Error('Response was not an array of steps');
      onUpdateSteps(newSteps);
    } catch (e) {
      setExpandError(`Couldn't expand: ${e.message}`);
    } finally {
      setExpandLoading(false);
    }
  };

  const fetchSubstitute = async (ingredient) => {
    setSubLoading(true);
    setSubResult(null);
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 250,
          system: 'You suggest cooking substitutions. Be concise — 1 short sentence with the best substitute, then ½ sentence on flavour/texture difference if relevant. No headers, no lists.',
          messages: [{
            role: 'user',
            content: `In the recipe "${recipe.name}", what's the best substitute for ${ingredient.name}? Consider the cooking context.`
          }],
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
      setSubResult({ ingredient: ingredient.name, text });
    } catch (e) {
      setSubResult({ ingredient: ingredient.name, text: `Couldn't fetch: ${e.message}` });
    } finally {
      setSubLoading(false);
    }
  };

  // Keep screen awake
  useEffect(() => {
    let lock = null;
    navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});
    return () => { lock?.release(); };
  }, []);

  // Timer countdown
  useEffect(() => {
    if (!timer?.running) return;
    const interval = setInterval(() => {
      setTimer(t => {
        if (!t?.running) return t;
        if (t.remaining <= 1) {
          if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
          return { ...t, remaining: 0, running: false, done: true };
        }
        return { ...t, remaining: t.remaining - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timer?.running]);

  const currentTimers = steps[step] ? findTimers(steps[step]) : [];
  const currentParts = steps[step] ? parseStepIngredients(steps[step], recipe.ingredients) : [];

  const handleDone = () => setShowLog(true);

  const handleSaveLog = () => {
    onLogCook({ date: new Date().toISOString(), rating: logRating, note: logNote.trim() });
    onClose();
  };

  function formatSecs(s) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
    return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
  }

  // Log sheet overlay
  if (showLog) {
    return (
      <div className="mp-cookmode ember-night">
        <div className="mp-cookmode-log-sheet">
          <div className="mp-cookmode-log-emoji">🍽️</div>
          <h2 className="mp-display" style={{color:'var(--ink)', fontFamily:"'Fraunces', serif", fontStyle:'italic', fontWeight:400, fontSize:28, marginBottom:6}}>How did it go?</h2>
          <div className="mp-cookmode-stars">
            {[1,2,3,4,5].map(n => (
              <button key={n} className="mp-cookmode-star-btn" onClick={() => setLogRating(n)}>
                <Star size={32} fill={n <= logRating ? 'currentColor' : 'none'} style={{color: n <= logRating ? 'var(--ai)' : 'rgba(var(--ink-rgb),0.3)'}} />
              </button>
            ))}
          </div>
          <p style={{fontSize:12, color:'var(--meta)', marginBottom:16}}>Logged to cook history — syncs to both phones</p>
          <textarea
            className="mp-cookmode-log-note"
            placeholder="Any notes for next time? (optional)"
            value={logNote}
            onChange={e => setLogNote(e.target.value)}
            rows={3}
          />
          <button className="mp-cookmode-nav-btn mp-cookmode-nav-done" style={{flex:'none', width:'100%', margin:'8px 0 0'}} onClick={handleSaveLog}>
            <Check size={18} /> Save & finish
          </button>
          <button className="mp-cookmode-skip-btn" onClick={onClose}>Skip</button>
        </div>
      </div>
    );
  }

  return (
    <div className="mp-cookmode ember-night">
      <div className="mp-cookmode-header">
        <div className="mp-cookmode-recipe-name">{recipe.name}</div>
        <div style={{display:'flex', gap:8, alignItems:'center'}}>
          {steps.length > 0 && (
            <button
              className="mp-ai-btn"
              onClick={expandSteps}
              disabled={expandLoading}
              title="Use AI to make these steps more thorough"
            >
              {expandLoading ? <><RefreshCw size={11} className="mp-sync-spin" /> expanding…</> : <><Sparkles size={11} /> detail++</>}
            </button>
          )}
          <button className="mp-cookmode-close" onClick={onClose}><X size={22} /></button>
        </div>
      </div>
      {expandError && (
        <div className="mp-diag-error" style={{margin:'0 16px 8px'}}>{expandError}</div>
      )}

      {steps.length > 0 && (() => {
        const r = 52, circumference = 2 * Math.PI * r;
        const fraction = (step + 1) / steps.length;
        return (
          <div className="mp-cookmode-arc-wrap">
            <div style={{position:'relative', width:112, height:112}}>
              <svg width="112" height="112" viewBox="0 0 112 112">
                <circle className="mp-cookmode-arc-track" cx="56" cy="56" r={r} strokeWidth="6" />
                <circle
                  className="mp-cookmode-arc-fill"
                  cx="56" cy="56" r={r} strokeWidth="6"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: circumference,
                    strokeDashoffset: circumference * (1 - fraction),
                    transform: 'rotate(-90deg)',
                    transformOrigin: '56px 56px',
                  }}
                />
              </svg>
              <div className="mp-cookmode-arc-center">
                <span className="mp-cookmode-arc-num">{step + 1} / {steps.length}</span>
                <span className="mp-cookmode-arc-label">Steps</span>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="mp-cookmode-body" onClick={() => setActiveIng(null)}>
        {steps.length === 0 ? (
          <div className="mp-cookmode-empty">
            <UtensilsCrossed size={48} style={{opacity:0.3, marginBottom:16}} />
            <div style={{fontSize:22, fontWeight:500, marginBottom:8}}>No steps yet</div>
            <p style={{color:'rgba(var(--ink-rgb),0.6)', fontSize:15, lineHeight:1.6}}>Add cooking steps to this recipe in the editor.</p>
          </div>
        ) : (
          <>
            <div className="mp-cookmode-step-num">Step {step + 1}</div>
            {/* Inline ingredient taps */}
            <div className="mp-cookmode-step-text">
              {currentParts.map((part, i) =>
                part.ing ? (
                  <button
                    key={i}
                    className={`mp-ing-tap ${activeIng === i ? 'active' : ''}`}
                    onClick={(e) => { e.stopPropagation(); setActiveIng(activeIng === i ? null : i); }}
                  >
                    {part.text}
                    {activeIng === i && (
                      <span className="mp-ing-popup mp-ing-popup-rich" onClick={(e) => e.stopPropagation()}>
                        <span className="mp-ing-popup-qty">{formatAmount(part.ing.amount, part.ing.unit)}</span>
                        <button
                          className="mp-ing-popup-sub"
                          onClick={(e) => { e.stopPropagation(); fetchSubstitute(part.ing); setActiveIng(null); }}
                        >
                          <Sparkles size={10} /> no this?
                        </button>
                      </span>
                    )}
                  </button>
                ) : (
                  <span key={i}>{part.text}</span>
                )
              )}
            </div>

            {/* AI substitution result */}
            {(subLoading || subResult) && (
              <div className="mp-cookmode-sub-result">
                {subLoading ? (
                  <div style={{display:'flex', alignItems:'center', gap:8}}>
                    <RefreshCw size={14} className="mp-sync-spin" /> finding a substitute…
                  </div>
                ) : (
                  <>
                    <div style={{fontSize:11, color:'var(--ai)', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:4, fontWeight:600}}>
                      substitute for {subResult.ingredient}
                    </div>
                    <div>{subResult.text}</div>
                    <button
                      style={{background:'transparent', border:'none', color:'rgba(var(--ink-rgb),0.5)', fontSize:11, marginTop:6, cursor:'pointer', padding:0, fontFamily:'inherit'}}
                      onClick={() => setSubResult(null)}
                    >dismiss</button>
                  </>
                )}
              </div>
            )}

            {/* Auto-detected timers */}
            {currentTimers.length > 0 && (
              <div className="mp-cookmode-timers">
                {currentTimers.map((t, i) => (
                  <button
                    key={i}
                    className="mp-cookmode-timer-btn"
                    onClick={() => setTimer({ label: t.label, total: t.seconds, remaining: t.seconds, running: true, done: false })}
                  >
                    <Timer size={14} /> {t.label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Active timer display */}
      {timer && (
        <div className={`mp-cookmode-timer-display ${timer.done ? 'done' : ''}`}>
          <div className="mp-cookmode-timer-label">{timer.label}</div>
          <div className="mp-cookmode-timer-time">{formatSecs(timer.remaining)}</div>
          <div style={{display:'flex', gap:8}}>
            <button className="mp-cookmode-timer-ctrl" onClick={() => setTimer(t => ({ ...t, running: !t.running }))}>
              {timer.running ? '⏸' : '▶'}
            </button>
            <button className="mp-cookmode-timer-ctrl" onClick={() => setTimer(null)}>✕</button>
          </div>
        </div>
      )}

      {/* Ingredient drawer */}
      <div className={`mp-cookmode-ingredients ${showIngredients ? 'open' : ''}`}>
        <button className="mp-cookmode-ing-toggle" onClick={() => setShowIngredients(s => !s)}>
          <ClipboardList size={16} />
          {showIngredients ? 'Hide ingredients' : 'All ingredients'}
          <ChevronRight size={14} style={{ transform: showIngredients ? 'rotate(90deg)' : 'rotate(-90deg)', transition: 'transform 0.2s', marginLeft: 'auto' }} />
        </button>
        {showIngredients && (
          <ul className="mp-cookmode-ing-list">
            {recipe.ingredients.map((ing, i) => (
              <li key={i}><span style={{color:'var(--accent-hi)', fontFamily:'ui-monospace, Menlo, monospace', minWidth:80, display:'inline-block'}}>{formatAmount(ing.amount, ing.unit)}</span>{ing.name}</li>
            ))}
          </ul>
        )}
      </div>

      {steps.length > 0 && (
        <div className="mp-cookmode-nav">
          <button className="mp-cookmode-prev-circle" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0} aria-label="Previous step">
            <ChevronLeft size={22} />
          </button>
          {step < steps.length - 1 ? (
            <button className="mp-cookmode-nav-btn mp-cookmode-nav-next" onClick={() => { setStep(s => Math.min(steps.length - 1, s + 1)); setActiveIng(null); }}>
              Next step <ChevronRight size={20} />
            </button>
          ) : (
            <button className="mp-cookmode-nav-btn mp-cookmode-nav-done" onClick={handleDone}>
              <Check size={20} /> Done
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ServingsStepper({ value, onChange, min = 1 }) {
  return (
    <div className="mp-stepper">
      <button onClick={() => onChange(Math.max(min, value - 1))}><Minus size={16} /></button>
      <span className="mp-stepper-value">{value}</span>
      <button onClick={() => onChange(value + 1)}><Plus size={16} /></button>
    </div>
  );
}

function EditRecipeSheet({ recipe, onClose, onSave }) {
  const isNew = !recipe.id;
  const [form, setForm] = useState({
    id: recipe.id,
    name: recipe.name || '',
    cuisine: recipe.cuisine || '',
    time: recipe.time || '',
    servings: recipe.servings || 2,
    mealType: recipe.mealType || 'dinner',
    makesLeftovers: recipe.makesLeftovers || false,
    photo: recipe.photo || '',
    tags: recipe.tags || [],
    notes: recipe.notes || '',
    steps: recipe.steps || [],
    ingredients: recipe.ingredients?.length ? [...recipe.ingredients] : [{ name: '', amount: 1, unit: '', aisle: 'pantry' }],
  });
  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setIng = (i, k, v) => setForm(f => ({ ...f, ingredients: f.ingredients.map((x, idx) => idx === i ? { ...x, [k]: v } : x) }));
  const addIng = () => setForm(f => ({ ...f, ingredients: [...f.ingredients, { name: '', amount: 1, unit: '', aisle: 'pantry' }] }));
  const removeIng = (i) => setForm(f => ({ ...f, ingredients: f.ingredients.filter((_, idx) => idx !== i) }));
  const setStep = (i, v) => setForm(f => ({ ...f, steps: f.steps.map((s, idx) => idx === i ? v : s) }));
  const addStep = () => setForm(f => ({ ...f, steps: [...f.steps, ''] }));
  const removeStep = (i) => setForm(f => ({ ...f, steps: f.steps.filter((_, idx) => idx !== i) }));
  const toggleTag = (t) => setField('tags', form.tags.includes(t) ? form.tags.filter(x => x !== t) : [...form.tags, t]);
  const canSave = form.name.trim() && form.ingredients.some(i => i.name.trim());
  const handleSave = () => onSave({
    ...form,
    name: form.name.trim(),
    servings: Number(form.servings) || 1,
    photo: form.photo || null,
    steps: form.steps.filter(s => s.trim()),
    ingredients: form.ingredients.filter(i => i.name.trim()).map(i => ({ ...i, name: i.name.trim(), amount: Number(i.amount) || 0 })),
  });

  return (
    <div className="mp-sheet" onClick={onClose}>
      <div className="mp-sheet-content" onClick={e => e.stopPropagation()}>
        <header className="mp-editor-header mp-sheet-header-safe">
          <button className="mp-detail-photo-btn mp-editor-cancel" onClick={onClose} aria-label="Cancel"><X size={18} /></button>
          <span className="mp-editor-header-title">{isNew ? 'New recipe' : 'Edit recipe'}</span>
          <button className={`mp-save-pill ${canSave ? '' : 'mp-save-pill-disabled'}`} disabled={!canSave} onClick={handleSave}>Save</button>
        </header>
        <div className="mp-sheet-body">
          <section className="mp-sheet-section" style={{marginTop:4}}>
            <label className="mp-label">Name</label>
            <input className="mp-input mp-input-name-hero" value={form.name} onChange={e => setField('name', e.target.value)} placeholder="e.g. Chickpea curry" />
          </section>

          <section className="mp-sheet-section mp-form-grid">
            <div><label className="mp-label">Cuisine</label><input className="mp-input" value={form.cuisine} onChange={e => setField('cuisine', e.target.value)} placeholder="Indian" /></div>
            <div><label className="mp-label">Time</label><input className="mp-input" value={form.time} onChange={e => setField('time', e.target.value)} placeholder="30 min" /></div>
            <div><label className="mp-label">Serves</label><input className="mp-input" type="number" min="1" value={form.servings} onChange={e => setField('servings', e.target.value)} /></div>
          </section>

          <section className="mp-sheet-section">
            <label className="mp-label">Meal type</label>
            <div className="mp-tag-row">
              {MEAL_TYPES.map(mt => (
                <button key={mt.id} className={`mp-tag mp-tag-btn ${form.mealType === mt.id ? 'mp-tag-on' : ''}`} onClick={() => setField('mealType', mt.id)}>
                  {mt.emoji} {mt.label}
                </button>
              ))}
            </div>
          </section>

          <section className="mp-sheet-section">
            <div className="mp-toggle-row" onClick={() => setField('makesLeftovers', !form.makesLeftovers)}>
              <div>
                <div style={{fontWeight:500, fontSize:14}}>Makes leftovers</div>
                <div style={{fontSize:12, color:'var(--ink-2)', marginTop:2}}>Shows a "leftovers tomorrow?" prompt in the week view</div>
              </div>
              <div className={`mp-toggle ${form.makesLeftovers ? 'mp-toggle-on' : ''}`} />
            </div>
          </section>

          <section className="mp-sheet-section">
            <label className="mp-label">Tags</label>
            <div className="mp-tag-row">{TAGS.map(t => <button key={t} className={`mp-tag mp-tag-btn ${form.tags.includes(t) ? 'mp-tag-on' : ''}`} onClick={() => toggleTag(t)}>{t}</button>)}</div>
          </section>

          <section className="mp-sheet-section">
            <label className="mp-label">Photo URL (optional)</label>
            <input className="mp-input" type="url" placeholder="https://example.com/photo.jpg" value={form.photo || ''} onChange={e => setField('photo', e.target.value)} />
            {form.photo && (
              <div style={{marginTop:8, height:80, borderRadius:8, backgroundImage:`url(${form.photo})`, backgroundSize:'cover', backgroundPosition:'center', border:'0.5px solid var(--line)'}} />
            )}
          </section>

          <section className="mp-sheet-section">
            <div className="mp-pantry-section-head">
              <label className="mp-label">Ingredients</label>
              <button className="mp-link mp-link-accent" onClick={addIng}>＋ add</button>
            </div>
            <div className="mp-ing-edit-list">
              {form.ingredients.map((ing, i) => (
                <div key={i} className="mp-ing-edit">
                  <input className="mp-input mp-input-amount" type="number" step="0.1" placeholder="qty" value={ing.amount} onChange={e => setIng(i, 'amount', e.target.value)} />
                  <input className="mp-input mp-input-name" placeholder="ingredient" value={ing.name} onChange={e => setIng(i, 'name', e.target.value)} />
                  <input className="mp-input mp-input-unit" placeholder="unit" value={ing.unit} onChange={e => setIng(i, 'unit', e.target.value)} />
                  <select className="mp-input mp-input-aisle" value={ing.aisle} onChange={e => setIng(i, 'aisle', e.target.value)}>
                    {AISLES.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
                  </select>
                  <button className="mp-ing-del" onClick={() => removeIng(i)}><Trash size={14} /></button>
                </div>
              ))}
            </div>
          </section>

          <section className="mp-sheet-section">
            <div className="mp-pantry-section-head">
              <label className="mp-label">Cooking steps</label>
              <button className="mp-link mp-link-accent" onClick={addStep}>＋ add step</button>
            </div>
            {form.steps.length === 0 ? (
              <p style={{fontSize:13, color:'var(--ink-3)', fontStyle:'italic', margin:'4px 0'}}>No steps added yet. Steps power Cook Mode.</p>
            ) : (
              <p style={{fontSize:11, color:'var(--meta)', margin:'4px 0 8px'}}>These power Cook Mode — mention a duration (e.g. "simmer 12 minutes") to get an automatic timer.</p>
            )}
            <div className="mp-steps-list">
              {form.steps.map((s, i) => (
                <div key={i} className="mp-step-edit">
                  <div className="mp-step-num">{i + 1}</div>
                  <textarea className="mp-input mp-textarea mp-step-textarea" rows={2} placeholder={`Step ${i + 1}… e.g. "Simmer for 12 minutes"`} value={s} onChange={e => setStep(i, e.target.value)} />
                  <button className="mp-ing-del" onClick={() => removeStep(i)}><Trash size={14} /></button>
                </div>
              ))}
            </div>
          </section>

          <section className="mp-sheet-section">
            <label className="mp-label">Notes</label>
            <textarea className="mp-input mp-textarea" rows="3" value={form.notes} onChange={e => setField('notes', e.target.value)} placeholder="Tips, substitutions, side dish ideas…" />
          </section>
        </div>

        <div className="mp-sheet-close-footer">
          <button className="mp-sheet-close-btn" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function FilterSheet({ filters, setFilters, favourites, onClose }) {
  const toggleTag = (t) => setFilters(f => ({ ...f, tags: f.tags.includes(t) ? f.tags.filter(x => x !== t) : [...f.tags, t] }));
  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Filter</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          <section className="mp-sheet-section">
            <button className={`mp-tag mp-tag-btn ${filters.favs ? 'mp-tag-on' : ''}`} onClick={() => setFilters(f => ({ ...f, favs: !f.favs }))}>
              <Star size={12} fill={filters.favs ? 'currentColor' : 'none'} style={{ marginRight: 4, verticalAlign: '-2px' }} />
              favourites only ({favourites.length})
            </button>
          </section>
          <section className="mp-sheet-section">
            <label className="mp-label">Meal type</label>
            <div className="mp-tag-row">
              <button className={`mp-tag mp-tag-btn ${filters.mealType === 'all' ? 'mp-tag-on' : ''}`} onClick={() => setFilters(f => ({ ...f, mealType: 'all' }))}>All</button>
              {MEAL_TYPES.map(mt => (
                <button key={mt.id} className={`mp-tag mp-tag-btn ${filters.mealType === mt.id ? 'mp-tag-on' : ''}`} onClick={() => setFilters(f => ({ ...f, mealType: mt.id }))}>
                  {mt.emoji} {mt.label}
                </button>
              ))}
            </div>
          </section>
          <section className="mp-sheet-section">
            <label className="mp-label">Tags</label>
            <div className="mp-tag-row">{TAGS.map(t => <button key={t} className={`mp-tag mp-tag-btn ${filters.tags.includes(t) ? 'mp-tag-on' : ''}`} onClick={() => toggleTag(t)}>{t}</button>)}</div>
          </section>
          <div className="mp-sheet-actions">
            <button className="mp-btn mp-btn-ghost" onClick={() => setFilters({ tags: [], favs: false, mealType: 'all' })}>clear all</button>
            <button className="mp-btn mp-btn-primary" onClick={onClose}>done</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── AI Recipe Import ──────────────────────────────────────────
function SettingsSheet({ defaultServings, onSetServings, onClose, diagnostics, householdId, hasSupabase, onTestWrite, onHardResync, onForceSync, theme, onSetTheme, onOpenCookHistory, onInventOpen, onFridgeOpen, onOpenTimeline, onOpenTemplates, syncStatus }) {
  const [servings, setServings] = useState(defaultServings);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const formatTime = (d) => {
    if (!d) return '—';
    const seconds = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    return `${Math.floor(seconds / 3600)}h ago`;
  };

  const TOOL_ROWS = [
    { icon: <Sparkles size={16} />, ai: true, label: 'Invent a recipe', sub: 'Suggest dishes from your pantry', onClick: onInventOpen },
    { icon: <Camera size={16} />, label: 'Snap the fridge', sub: 'Photo → pantry items', onClick: onFridgeOpen },
    { icon: <Clock size={16} />, label: 'Cooking timeline', sub: 'Plan when each dish starts', onClick: onOpenTimeline },
    { icon: <Bookmark size={16} />, label: 'Week templates', sub: 'Save and reuse whole weeks', onClick: onOpenTemplates },
  ];

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()}>
        <div className="mp-tools-handle" />
        <header className="mp-sheet-header mp-tools-header">
          <div>
            <h3 className="mp-display mp-tools-title">Tools</h3>
            <p className="mp-tools-sub">power features live here</p>
          </div>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          <section className="mp-sheet-section mp-tools-rows">
            {TOOL_ROWS.map(row => (
              <button key={row.label} className="mp-tools-row" onClick={row.onClick}>
                <span className={`mp-tools-row-icon ${row.ai ? 'mp-tools-row-icon-ai' : ''}`}>{row.icon}</span>
                <span className="mp-tools-row-text">
                  <span className="mp-tools-row-label">{row.label}</span>
                  <span className="mp-tools-row-sub">{row.sub}</span>
                </span>
                <ChevronRight size={16} style={{color:'var(--meta)', flexShrink:0}} />
              </button>
            ))}
          </section>

          <section className="mp-sheet-section">
            <label className="mp-label">Default servings (your household size)</label>
            <p style={{fontSize:12, color:'var(--ink-2)', margin:'4px 0 12px', lineHeight:1.5}}>
              When you assign a recipe to a day, it'll default to this many servings.
            </p>
            <div style={{display:'flex', alignItems:'center', gap:10}}>
              <button className="mp-btn mp-btn-ghost" style={{width:44, padding:8, flex:0}} onClick={() => setServings(s => Math.max(1, s - 1))}>−</button>
              <input className="mp-input" type="number" min="1" max="20" value={servings}
                onChange={e => setServings(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                style={{textAlign:'center', flex:1, fontFamily:'Fraunces, serif', fontSize:24, fontWeight:500}} />
              <button className="mp-btn mp-btn-ghost" style={{width:44, padding:8, flex:0}} onClick={() => setServings(s => Math.min(20, s + 1))}>+</button>
            </div>
            <div style={{display:'flex', gap:8, marginTop:14}}>
              <button className="mp-btn mp-btn-ghost" onClick={onClose}>Cancel</button>
              <button className="mp-btn mp-btn-primary" onClick={() => { onSetServings(servings); onClose(); }}>Save</button>
            </div>
          </section>

          <section className="mp-sheet-section">
            <label className="mp-label">Cook history</label>
            <p style={{fontSize:12, color:'var(--ink-2)', margin:'4px 0 8px', lineHeight:1.5}}>
              See a calendar of everything you've actually cooked.
            </p>
            <button className="mp-btn mp-btn-ghost" onClick={onOpenCookHistory}>
              <Calendar size={14} /> View cook history
            </button>
          </section>

          <section className="mp-sheet-section">
            <label className="mp-label">Theme</label>
            <p style={{fontSize:12, color:'var(--ink-2)', margin:'4px 0 4px', lineHeight:1.5}}>
              Auto follows your phone's light / dark setting. Syncs across all your devices.
            </p>
            <div className="mp-theme-grid">
              {THEMES.map(t => (
                <button
                  key={t.id}
                  className={`mp-theme-card ${theme === t.id ? 'mp-theme-card-on' : ''}`}
                  onClick={() => onSetTheme(t.id)}
                >
                  <div className={`mp-theme-swatch ${t.swatchClass}`} />
                  <div className="mp-theme-label">{t.label}</div>
                </button>
              ))}
            </div>
          </section>

          <section className="mp-sheet-section">
            <div className="mp-pantry-section-head">
              <h3 className="mp-aisle-label" style={{display:'flex', alignItems:'center', gap:8}}>
                <Activity size={13} style={{color:'var(--ok)'}} />
                Sync diagnostics
                {hasSupabase && <span className={`mp-sync-dot mp-sync-${syncStatus === 'syncing' ? 'saving' : syncStatus}`} style={{marginLeft:2}} />}
              </h3>
              <button className="mp-link" onClick={() => setShowDiagnostics(s => !s)}>
                {showDiagnostics ? 'hide' : 'show details'}
              </button>
            </div>
            <p className="mp-tools-row-sub" style={{margin:'-4px 0 8px'}}>household {householdId.slice(0, 8)}… · realtime {diagnostics.realtimeStatus} · synced {formatTime(diagnostics.lastSaveOk)}</p>

            <div className="mp-diag-list">
              <div className="mp-diag-row">
                <span>Supabase configured</span>
                <span className={hasSupabase ? 'mp-diag-ok' : 'mp-diag-bad'}>
                  {hasSupabase ? '✓ yes' : '✗ NO — env vars missing'}
                </span>
              </div>
              <div className="mp-diag-row">
                <span>Household ID</span>
                <span className="mp-diag-mono">{householdId}</span>
              </div>
              <div className="mp-diag-row">
                <span>Realtime</span>
                <span className={diagnostics.realtimeStatus === 'subscribed' ? 'mp-diag-ok' : 'mp-diag-warn'}>
                  {diagnostics.realtimeStatus}
                </span>
              </div>
              <div className="mp-diag-row">
                <span>Last save</span>
                <span>{formatTime(diagnostics.lastSaveOk)}</span>
              </div>
              <div className="mp-diag-row">
                <span>Last load</span>
                <span>{formatTime(diagnostics.lastLoadOk)}</span>
              </div>
              {showDiagnostics && (
                <>
                  <div className="mp-diag-row">
                    <span>Saves performed</span>
                    <span>{diagnostics.saveCount}</span>
                  </div>
                  <div className="mp-diag-row">
                    <span>Realtime msgs received</span>
                    <span>{diagnostics.incomingCount}</span>
                  </div>
                  <div className="mp-diag-row">
                    <span>Polls performed</span>
                    <span>{diagnostics.pollCount}</span>
                  </div>
                  {diagnostics.lastSaveError && (
                    <div className="mp-diag-error">
                      <strong>Last save error:</strong><br />{diagnostics.lastSaveError}
                    </div>
                  )}
                  {diagnostics.lastLoadError && (
                    <div className="mp-diag-error">
                      <strong>Last load error:</strong><br />{diagnostics.lastLoadError}
                    </div>
                  )}
                </>
              )}
            </div>

            <div style={{display:'flex', flexDirection:'column', gap:8, marginTop:14}}>
              <button className="mp-btn mp-btn-ghost" onClick={onForceSync}>
                <RefreshCw size={14} /> Pull from server now
              </button>
              <button className="mp-btn mp-btn-ghost" onClick={onTestWrite}>
                <Check size={14} /> Test write (verify round-trip)
              </button>
              <button className="mp-btn mp-btn-ghost" onClick={onHardResync} style={{color: 'var(--danger)'}}>
                <RotateCcw size={14} /> Hard reset: replace local with server
              </button>
            </div>
          </section>

          {!hasSupabase && (
            <section className="mp-sheet-section">
              <div className="mp-diag-error">
                <strong>Sync is OFF on this device.</strong><br />
                The Supabase environment variables haven't loaded. Things you can try:<br />
                <br />
                • Pull-to-refresh this page<br />
                • Force-quit the app and reopen<br />
                • If on PWA: uninstall and reinstall from the browser<br />
                • Check VITE_SUPABASE_URL is set in Vercel and you've redeployed
              </div>
            </section>
          )}
        </div>

        <div className="mp-sheet-close-footer">
          <button className="mp-sheet-close-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function InventRecipeSheet({ pantry, recipes = [], defaultServings, onClose, onSaveRecipe }) {
  const [selectedItems, setSelectedItems] = useState(() => new Set(pantry));
  const [mealType, setMealType] = useState('any');
  const [timeLimit, setTimeLimit] = useState('any');
  const [count, setCount] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());

  const toggleItem = (item) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(item)) next.delete(item); else next.add(item);
      return next;
    });
  };

  const generate = async () => {
    if (selectedItems.size === 0) return;
    setLoading(true);
    setError('');
    setResults([]);

    const items = Array.from(selectedItems);
    const constraints = [];
    if (mealType !== 'any') constraints.push(`meal type: ${mealType}`);
    if (timeLimit !== 'any') constraints.push(`under ${timeLimit} minutes total`);

    const prompt = `You're a creative home cook. Given these ingredients I have on hand, suggest ${count} distinct recipes that primarily use them.

Available ingredients:
${items.map(i => `- ${i}`).join('\n')}

${constraints.length > 0 ? 'Constraints: ' + constraints.join(', ') + '.' : ''}
${tasteBlock(recipes)}
Rules:
- Each recipe must mostly use ingredients from the list above
- You can assume basic pantry staples are always available: salt, pepper, oil, water, butter
- Vary the recipes — different meal types, cuisines, or cooking methods
- Keep them realistic for a home kitchen
- Serves ${defaultServings} unless the recipe makes more sense at a different size (e.g. batch cooking)

Return ONLY a JSON array — no markdown, no backticks, no preamble:
[
  {
    "name": "string",
    "cuisine": "short descriptor like 'Italian' or 'Sheet pan'",
    "time": "e.g. '25 min' or '45 min + rest'",
    "servings": ${defaultServings},
    "mealType": "breakfast|lunch|dinner|snack",
    "tags": ["quick", "high-protein", "veggie", "high-fibre", "one-pot", etc],
    "makesLeftovers": true|false,
    "notes": "one-line tip or context",
    "ingredients": [
      {"name": "string", "amount": number, "unit": "g|kg|ml|tsp|tbsp|cup|" or empty, "aisle": "produce|meat|dairy|pantry|bakery|frozen|spices|drinks|other"}
    ],
    "steps": ["full sentence", "full sentence", ...]
  }
]`;

    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 4000,
          system: 'You design recipes that respect the ingredient constraints. Return ONLY valid JSON — no markdown, no commentary.',
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error('Could not parse recipes from response');
      const recipes = JSON.parse(match[0]);
      if (!Array.isArray(recipes)) throw new Error('Response was not an array of recipes');
      setResults(recipes);
    } catch (e) {
      setError(`Couldn't generate: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = (recipe, idx) => {
    onSaveRecipe(recipe);
    setSavedIds(prev => new Set([...prev, idx]));
  };

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()} style={{maxHeight:'90vh'}}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Invent a recipe</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          {results.length === 0 && !loading && (
            <>
              <p style={{fontSize:13, color:'var(--ink-2)', marginBottom:14}}>
                Claude will suggest {count} recipes using ingredients from your pantry. Untick anything you don't want to use.
              </p>

              <section className="mp-sheet-section">
                <h3 className="mp-aisle-label">Using these ({selectedItems.size} of {pantry.length})</h3>
                <div className="mp-tag-row" style={{maxHeight:200, overflowY:'auto'}}>
                  {pantry.map(item => {
                    const on = selectedItems.has(item);
                    return (
                      <button key={item} className={`mp-pantry-pill ${on ? 'mp-pantry-pill-on' : ''}`} onClick={() => toggleItem(item)}>
                        {item}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="mp-sheet-section">
                <h3 className="mp-aisle-label">Meal type</h3>
                <div className="mp-tag-row">
                  {['any', 'breakfast', 'lunch', 'dinner', 'snack'].map(mt => (
                    <button key={mt} className={`mp-tag mp-tag-btn ${mealType === mt ? 'mp-tag-on' : ''}`} onClick={() => setMealType(mt)}>
                      {mt}
                    </button>
                  ))}
                </div>
              </section>

              <section className="mp-sheet-section">
                <h3 className="mp-aisle-label">Time limit</h3>
                <div className="mp-tag-row">
                  {[['any', 'any'], ['15', 'under 15 min'], ['30', 'under 30 min'], ['60', 'under 1 hr']].map(([val, label]) => (
                    <button key={val} className={`mp-tag mp-tag-btn ${timeLimit === val ? 'mp-tag-on' : ''}`} onClick={() => setTimeLimit(val)}>
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="mp-sheet-section">
                <h3 className="mp-aisle-label">How many ideas?</h3>
                <div className="mp-tag-row">
                  {[2, 3, 4, 5].map(n => (
                    <button key={n} className={`mp-tag mp-tag-btn ${count === n ? 'mp-tag-on' : ''}`} onClick={() => setCount(n)}>
                      {n}
                    </button>
                  ))}
                </div>
              </section>

              {error && <div className="mp-diag-error" style={{marginTop:14}}>{error}</div>}

              <div style={{display:'flex', gap:8, marginTop:14}}>
                <button className="mp-btn mp-btn-ghost" onClick={onClose}>Cancel</button>
                <button className={`mp-btn mp-btn-primary ${selectedItems.size === 0 ? 'mp-btn-disabled' : ''}`}
                        disabled={selectedItems.size === 0}
                        onClick={generate}>
                  <Sparkles size={14} /> Generate
                </button>
              </div>
            </>
          )}

          {loading && (
            <div style={{padding:'3rem 1rem', textAlign:'center'}}>
              <RefreshCw size={28} className="mp-sync-spin" style={{color: 'var(--accent)', marginBottom: 12}} />
              <div style={{fontSize:14, color:'var(--ink-2)'}}>Claude is cooking…</div>
              <div style={{fontSize:11, color:'var(--ink-3)', marginTop:6}}>This takes ~15-30 seconds</div>
            </div>
          )}

          {results.length > 0 && (
            <>
              <p style={{fontSize:13, color:'var(--ink-2)', marginBottom:14}}>
                {results.length} ideas — tap "Save" on any you like to add to your recipes.
              </p>
              {results.map((r, idx) => (
                <div key={idx} className="mp-invent-result">
                  <div className="mp-invent-result-head">
                    <div>
                      <div className="mp-invent-result-name">{r.name}</div>
                      <div className="mp-invent-result-meta">{r.cuisine || 'Recipe'} · {r.time || ''} · serves {r.servings || defaultServings}</div>
                    </div>
                    <button
                      className={`mp-btn ${savedIds.has(idx) ? 'mp-btn-ghost' : 'mp-btn-primary'}`}
                      style={{flex:0, padding:'8px 14px', fontSize:13}}
                      disabled={savedIds.has(idx)}
                      onClick={() => handleSave(r, idx)}
                    >
                      {savedIds.has(idx) ? <><Check size={14} /> Saved</> : 'Save'}
                    </button>
                  </div>
                  {r.tags?.length > 0 && (
                    <div className="mp-tag-row" style={{margin:'8px 0'}}>
                      {r.tags.map(t => <span key={t} className="mp-tag">{t}</span>)}
                    </div>
                  )}
                  {r.notes && <p style={{fontSize:12, color:'var(--ink-2)', fontStyle:'italic', margin:'4px 0 8px'}}>{r.notes}</p>}
                  <details>
                    <summary style={{fontSize:12, color:'var(--ink-3)', cursor:'pointer', padding:'4px 0'}}>
                      {r.ingredients?.length || 0} ingredients · {r.steps?.length || 0} steps
                    </summary>
                    <div style={{padding:'8px 0', fontSize:13}}>
                      <strong style={{fontSize:11, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--ink-3)'}}>Ingredients</strong>
                      <ul style={{margin:'4px 0 10px', paddingLeft:18, color:'var(--ink-2)'}}>
                        {r.ingredients?.map((ing, i) => (
                          <li key={i}>{ing.amount}{ing.unit ? ' ' + ing.unit : ''} {ing.name}</li>
                        ))}
                      </ul>
                      <strong style={{fontSize:11, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--ink-3)'}}>Steps</strong>
                      <ol style={{margin:'4px 0 0', paddingLeft:18, color:'var(--ink-2)', lineHeight:1.5}}>
                        {r.steps?.map((step, i) => <li key={i} style={{marginBottom:4}}>{step}</li>)}
                      </ol>
                    </div>
                  </details>
                </div>
              ))}
              <div style={{display:'flex', gap:8, marginTop:14}}>
                <button className="mp-btn mp-btn-ghost" onClick={() => { setResults([]); setSavedIds(new Set()); }}>← Try again</button>
                <button className="mp-btn mp-btn-primary" onClick={onClose}>Done</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ImportSheet({ onClose, onSave }) {
  const [mode, setMode] = useState('url');
  const [url, setUrl] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState(null);
  const [error, setError] = useState('');
  const photoInputRef = useRef(null);

  const EXTRACTION_PROMPT = `Return ONLY this JSON — no markdown, no explanation:
{"name":"","cuisine":"","time":"","servings":2,"mealType":"dinner","makesLeftovers":false,"photo":null,"tags":[],"notes":"","steps":[],"ingredients":[{"name":"","amount":1,"unit":"","aisle":"pantry"}]}
For aisle: produce|meat|fish|dairy|pantry|spices|bakery|frozen|other
For tags: quick|veggie|high-iron|high-protein|comfort|freezer-friendly|one-tray|weeknight|weekend|meal-prep`;

  const extract = async (content, isImage = false) => {
    setLoading(true);
    setError('');
    try {
      const userContent = isImage
        ? [content, { type: 'text', text: `Extract the recipe from this image.\n\n${EXTRACTION_PROMPT}` }]
        : (mode === 'url'
            ? `Fetch and extract the recipe from this URL: ${url}\n\n${EXTRACTION_PROMPT}`
            : `Extract and structure this recipe:\n\n${pasteText}\n\n${EXTRACTION_PROMPT}`);

      // Call our Vercel serverless function (which proxies to Anthropic with the API key)
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 2000,
          ...(!isImage && mode === 'url' ? { tools: [{ type: 'web_search_20260209', name: 'web_search' }] } : {}),
          system: 'You extract recipes and return ONLY a valid JSON object — no markdown, no backticks.',
          messages: [{ role: 'user', content: userContent }],
        }),
      });

      const data = await res.json();
      if (data.error) throw new Error(data.error.message || 'API error');
      const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('No recipe data found in response');
      setExtracted(JSON.parse(match[0]));
    } catch (e) {
      setError(`Could not extract: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Resize + re-encode any image as JPEG (handles HEIC where browser supports it, drops large file sizes)
  const processImageFile = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1568;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const r = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * r);
            height = Math.round(height * r);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width; canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.85).split(',')[1]);
        } catch (err) { reject(err); }
      };
      img.onerror = () => reject(new Error('Could not read image (HEIC files from iPhone may need converting to JPG first — set Camera Format to "Most Compatible" in iPhone Settings, or take the photo from the in-app camera)'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const base64 = await processImageFile(file);
      await extract({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } }, true);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (extracted) {
    return (
      <div className="mp-sheet" onClick={onClose}>
        <div className="mp-sheet-content" onClick={e => e.stopPropagation()}>
          <header className="mp-sheet-header mp-sheet-header-safe">
            <button className="mp-back" onClick={() => setExtracted(null)}><ChevronLeft size={22} /></button>
            <button className="mp-btn mp-btn-primary mp-btn-small" onClick={() => onSave(extracted)}>Save recipe</button>
          </header>
          <div className="mp-sheet-body">
            <div className="mp-meta">Looks right? Tap Save to add it.</div>
            <h2 className="mp-display mp-sheet-title">{extracted.name || 'Unnamed recipe'}</h2>
            <div className="mp-meta" style={{marginTop:4}}>{extracted.cuisine} · {extracted.time} · serves {extracted.servings}</div>
            {extracted.steps?.length > 0 && (
              <section className="mp-sheet-section">
                <h3 className="mp-aisle-label">{extracted.steps.length} cooking steps</h3>
                <p className="mp-notes">{extracted.steps[0]}{extracted.steps.length > 1 ? '…' : ''}</p>
              </section>
            )}
            <section className="mp-sheet-section">
              <h3 className="mp-aisle-label">{extracted.ingredients?.length || 0} ingredients</h3>
              <ul className="mp-ing-list">
                {(extracted.ingredients || []).slice(0, 6).map((ing, i) => (
                  <li key={i} className="mp-ing-row">
                    <span className="mp-ing-amount">{formatAmount(ing.amount, ing.unit)}</span>
                    <span className="mp-ing-name">{ing.name}</span>
                  </li>
                ))}
                {(extracted.ingredients?.length || 0) > 6 && (
                  <li className="mp-ing-row" style={{color:'var(--ink-3)',fontSize:13}}>+{extracted.ingredients.length - 6} more…</li>
                )}
              </ul>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Import Recipe</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          <div className="mp-tag-row" style={{marginBottom:'1.25rem'}}>
            <button className={`mp-tag mp-tag-btn ${mode==='url'?'mp-tag-on':''}`} onClick={() => setMode('url')}><Link size={12} style={{marginRight:4,verticalAlign:'-2px'}} />URL</button>
            <button className={`mp-tag mp-tag-btn ${mode==='paste'?'mp-tag-on':''}`} onClick={() => setMode('paste')}><ClipboardList size={12} style={{marginRight:4,verticalAlign:'-2px'}} />Paste</button>
            <button className={`mp-tag mp-tag-btn ${mode==='photo'?'mp-tag-on':''}`} onClick={() => setMode('photo')}><Camera size={12} style={{marginRight:4,verticalAlign:'-2px'}} />Photo</button>
          </div>

          {mode === 'url' && (
            <>
              <label className="mp-label">Recipe URL</label>
              <input className="mp-input" type="url" placeholder="https://..." value={url} onChange={e => setUrl(e.target.value)} autoFocus />
              <p style={{fontSize:13,color:'var(--ink-2)',margin:'8px 0 0',lineHeight:1.6}}>Paste any recipe URL. Claude fetches and extracts everything automatically.</p>
            </>
          )}
          {mode === 'paste' && (
            <>
              <label className="mp-label">Recipe text</label>
              <textarea className="mp-input mp-textarea" rows={7} placeholder="Paste the full recipe here — title, ingredients, steps, everything…" value={pasteText} onChange={e => setPasteText(e.target.value)} autoFocus />
            </>
          )}
          {mode === 'photo' && (
            <div className="mp-photo-import">
              <div className="mp-photo-import-area" onClick={() => photoInputRef.current?.click()}>
                <Camera size={36} style={{opacity:0.35,marginBottom:12}} />
                <div style={{fontSize:15,fontWeight:500,marginBottom:6}}>Take a photo or choose from library</div>
                <div style={{fontSize:13,color:'var(--ink-3)'}}>Aim at a cookbook page, recipe card, or printed recipe</div>
              </div>
              <input ref={photoInputRef} type="file" accept="image/*" capture="environment" style={{display:'none'}} onChange={handlePhoto} />
            </div>
          )}

          {error && (
            <div style={{background:'rgba(var(--danger-rgb),.15)',borderRadius:8,padding:'10px 12px',fontSize:13,color:'var(--danger)',marginTop:10,lineHeight:1.5}}>{error}</div>
          )}

          {mode !== 'photo' && (
            <button
              className={`mp-btn mp-btn-primary ${(!loading && (mode==='url' ? url : pasteText)) ? '' : 'mp-btn-disabled'}`}
              style={{width:'100%',marginTop:'1rem'}}
              disabled={loading || !(mode === 'url' ? url : pasteText)}
              onClick={() => extract(null, false)}
            >
              {loading ? <><RefreshCw size={16} style={{animation:'mp-spin 1s linear infinite'}} /> Extracting…</> : 'Extract Recipe'}
            </button>
          )}
          {mode === 'photo' && loading && (
            <div style={{textAlign:'center',padding:'1rem',color:'var(--ink-2)',display:'flex',alignItems:'center',justifyContent:'center',gap:8}}>
              <RefreshCw size={16} style={{animation:'mp-spin 1s linear infinite'}} /> Reading photo…
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// TEMPLATES SHEET (#2)
// ============================================================
function TemplatesSheet({ templates, week, recipes, onClose, onSave, onApply, onDelete }) {
  const [newName, setNewName] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [appliedId, setAppliedId] = useState(null);

  const handleSave = () => {
    if (!newName.trim()) return;
    onSave(newName);
    setNewName('');
    setShowSaveForm(false);
  };

  // Count meals in current week for the save preview
  const currentWeekCount = Object.values(week).reduce((sum, day) => {
    if (!day) return sum;
    return sum + Object.values(day).filter(s => s && !s.isLeftover && !s.isSkipped).length;
  }, 0);

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Week templates</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          <p style={{fontSize:13, color:'var(--ink-2)', marginBottom:14}}>
            Save your current week as a reusable template, or apply a saved template to overwrite this week.
          </p>

          {!showSaveForm && (
            <button className="mp-btn mp-btn-primary" onClick={() => setShowSaveForm(true)} disabled={currentWeekCount === 0}>
              <Bookmark size={14} /> Save current week as template
            </button>
          )}
          {currentWeekCount === 0 && !showSaveForm && (
            <p className="mp-tiny" style={{marginTop:6, color:'var(--ink-3)'}}>Plan some meals before saving a template.</p>
          )}

          {showSaveForm && (
            <div className="mp-custom-add">
              <input
                className="mp-input mp-input-name" autoFocus
                placeholder="e.g. Standard week, Low-carb, Date week…"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSave()}
              />
              <p className="mp-tiny" style={{marginTop:6, color:'var(--ink-3)'}}>Saving {currentWeekCount} planned meals.</p>
              <div style={{display:'flex', gap:8, marginTop:8}}>
                <button className="mp-btn mp-btn-ghost" onClick={() => { setShowSaveForm(false); setNewName(''); }}>Cancel</button>
                <button className={`mp-btn mp-btn-primary ${!newName.trim() ? 'mp-btn-disabled' : ''}`} disabled={!newName.trim()} onClick={handleSave}>Save</button>
              </div>
            </div>
          )}

          <section className="mp-sheet-section" style={{marginTop:24}}>
            <h3 className="mp-aisle-label">Saved templates ({templates.length})</h3>
            {templates.length === 0 ? (
              <p style={{fontSize:13, color:'var(--ink-3)', fontStyle:'italic', margin:'8px 0 0'}}>
                No templates yet. Plan a great week, then come back here to save it.
              </p>
            ) : (
              <ul style={{listStyle:'none', margin:'8px 0 0', padding:0}}>
                {templates.map(t => {
                  const mealCount = Object.values(t.week).reduce((sum, day) => {
                    if (!day) return sum;
                    return sum + Object.values(day).filter(s => s && !s.isLeftover && !s.isSkipped).length;
                  }, 0);
                  const dateStr = new Date(t.createdAt).toLocaleDateString();
                  return (
                    <li key={t.id} className="mp-template-row">
                      <div style={{flex:1}}>
                        <div style={{fontFamily:'Fraunces, serif', fontSize:16, fontWeight:500}}>{t.name}</div>
                        <div className="mp-tiny" style={{marginTop:2, color:'var(--ink-3)'}}>{mealCount} meals · saved {dateStr}</div>
                      </div>
                      <button className="mp-btn mp-btn-ghost" style={{flex:0, padding:'6px 12px', fontSize:12}}
                        onClick={() => { if (window.confirm(`Apply "${t.name}" to this week? This overwrites your current plan.`)) { onApply(t.id); setAppliedId(t.id); setTimeout(() => onClose(), 800); } }}>
                        {appliedId === t.id ? <><Check size={14} /> applied</> : 'Apply'}
                      </button>
                      <button className="mp-shopping-del" onClick={() => { if (window.confirm(`Delete template "${t.name}"?`)) onDelete(t.id); }}><Trash size={13} /></button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// COOKING TIMELINE SHEET (#7)
// ============================================================
function TimelineSheet({ week, recipes, onClose }) {
  const [day, setDay] = useState(DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1]);
  const [mealTime, setMealTime] = useState('19:00');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeline, setTimeline] = useState(null);

  // Get the recipes planned for the selected day
  const slots = week[day] || {};
  const dishes = MEAL_SLOTS.map(slot => {
    const s = slots[slot];
    if (!s || s.isLeftover || s.isSkipped) return null;
    const r = recipes.find(r => r.id === s.recipeId);
    return r ? { slot, recipe: r } : null;
  }).filter(Boolean);

  // Use only dinner for timeline generation (or whichever is selected)
  const [selectedSlot, setSelectedSlot] = useState('dinner');
  const selected = dishes.find(d => d.slot === selectedSlot);

  const buildTimeline = async () => {
    if (!selected) return;
    setLoading(true);
    setError('');
    setTimeline(null);
    try {
      const r = selected.recipe;
      const stepsList = (r.steps || []).map((s, i) => `${i + 1}. ${s}`).join('\n');

      const prompt = `Build a working-backwards cooking timeline for this recipe so dinner is on the table at ${mealTime}.

Recipe: ${r.name}
Stated time: ${r.time || 'unknown'}
Serves ${r.servings}

Steps:
${stepsList}

Working from the eat-time (${mealTime}), schedule each major task. Group passive steps (oven roasting, marinating) so the cook isn't standing around. Account for resting time. Include pre-prep ("chop everything") as one block.

Return ONLY a JSON array. Each item is a single scheduled task. Use 24-hour times. No markdown:
[
  {"time": "17:45", "task": "Take chicken out of fridge to come to room temp", "duration": "1 hr passive"},
  {"time": "18:00", "task": "Preheat oven, peel and chop potatoes", "duration": "10 min"},
  ...
  {"time": "19:00", "task": "Serve", "duration": ""}
]

Be specific. Include preheat, prep, active cook, rest, plate-up. 6-12 entries.`;

      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1500,
          system: 'You schedule cooking tasks working backwards from a meal time. Return ONLY JSON.',
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error('parse error');
      setTimeline(JSON.parse(match[0]));
    } catch (e) {
      setError(`Couldn't build timeline: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Cooking timeline</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          <p style={{fontSize:13, color:'var(--ink-2)', marginBottom:14}}>
            Claude works backwards from your meal time to schedule each cooking task. Great for Sunday roasts and date nights.
          </p>

          <section className="mp-sheet-section">
            <h3 className="mp-aisle-label">Day</h3>
            <div className="mp-tag-row">
              {DAYS.map(d => (
                <button key={d} className={`mp-tag mp-tag-btn ${day === d ? 'mp-tag-on' : ''}`} onClick={() => setDay(d)}>
                  {d.slice(0, 3)}
                </button>
              ))}
            </div>
          </section>

          {dishes.length === 0 ? (
            <p style={{fontSize:13, color:'var(--ink-3)', fontStyle:'italic'}}>
              No meals planned for {day}. Plan something first.
            </p>
          ) : (
            <>
              <section className="mp-sheet-section">
                <h3 className="mp-aisle-label">Which meal</h3>
                <div className="mp-tag-row">
                  {dishes.map(d => (
                    <button key={d.slot} className={`mp-tag mp-tag-btn ${selectedSlot === d.slot ? 'mp-tag-on' : ''}`} onClick={() => setSelectedSlot(d.slot)}>
                      {d.slot} · {d.recipe.name}
                    </button>
                  ))}
                </div>
              </section>

              <section className="mp-sheet-section">
                <h3 className="mp-aisle-label">Eat at</h3>
                <input className="mp-input" type="time" value={mealTime} onChange={e => setMealTime(e.target.value)} style={{maxWidth:160}} />
              </section>

              <button className={`mp-btn mp-btn-primary ${loading || !selected ? 'mp-btn-disabled' : ''}`} disabled={loading || !selected} onClick={buildTimeline}>
                {loading ? <><RefreshCw size={14} className="mp-sync-spin" /> Building schedule…</> : <><Sparkles size={14} /> Build my timeline</>}
              </button>
              {error && <div className="mp-tiny" style={{color:'var(--danger)', marginTop:8}}>{error}</div>}

              {timeline && (
                <section className="mp-sheet-section" style={{marginTop:18}}>
                  <h3 className="mp-aisle-label">Schedule</h3>
                  <ol className="mp-timeline-list">
                    {timeline.map((item, i) => (
                      <li key={i} className="mp-timeline-item">
                        <div className="mp-timeline-time">{item.time}</div>
                        <div className="mp-timeline-task">
                          <div>{item.task}</div>
                          {item.duration && <div className="mp-tiny" style={{color:'var(--ink-3)', marginTop:2}}>{item.duration}</div>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// DISCOVERY SHEET (#18) — Tinder-style swipe through suggested recipes
// ============================================================
function DiscoverySheet({ recipes, favourites, dismissed, defaultServings, onClose, onSave, onDismiss }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [generated, setGenerated] = useState(false);

  // Build profile from existing recipes
  const generate = async () => {
    setLoading(true);
    setError('');
    setSuggestions([]);
    setIdx(0);
    try {
      // Gather signals: top tags, favourite cuisines, recent cooks
      const favRecipes = recipes.filter(r => favourites.includes(r.id));
      const allTags = recipes.flatMap(r => r.tags || []);
      const tagCount = {};
      allTags.forEach(t => tagCount[t] = (tagCount[t] || 0) + 1);
      const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t);
      const cuisines = [...new Set(recipes.map(r => r.cuisine).filter(Boolean))].slice(0, 10);
      const favSample = favRecipes.slice(0, 6).map(r => `${r.name} (${r.cuisine || 'unknown'})`);
      const allRecipeNames = recipes.map(r => r.name);

      const prompt = `Based on this person's recipe collection, suggest 5 NEW recipes they likely haven't tried but would enjoy.

Their favourites:
${favSample.length > 0 ? favSample.join('\n') : '(no favourites yet)'}

Common tags in their collection: ${topTags.join(', ')}
Cuisines they cook: ${cuisines.join(', ')}

Recipes they already have (don't repeat these):
${allRecipeNames.join(', ')}

Recipes they previously dismissed (don't suggest):
${dismissed.length > 0 ? dismissed.join(', ') : '(none)'}
${tasteBlock(recipes)}
Suggest 5 recipes that:
- Match the style/skill level of what they cook
- Add variety (different cuisine or technique they haven't explored)
- Are genuinely new to their collection
- Include a mix: 2-3 weeknight friendly, 1-2 more ambitious

Return ONLY a JSON array. No markdown, no preamble:
[
  {
    "name": "Recipe name",
    "cuisine": "short descriptor",
    "time": "e.g. '30 min'",
    "servings": ${defaultServings},
    "mealType": "breakfast|lunch|dinner|snack",
    "tags": ["..."],
    "notes": "one-line reason they'd enjoy this based on their collection",
    "ingredients": [{"name": "...", "amount": 0, "unit": "...", "aisle": "..."}],
    "steps": ["full sentence", "..."]
  }
]`;

      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 5000,
          system: 'You suggest recipes tailored to someone\'s taste based on their collection. Return ONLY valid JSON.',
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error('parse error');
      const list = JSON.parse(match[0]);
      if (!Array.isArray(list)) throw new Error('not an array');
      // Add a synthetic id to each so we can dismiss
      setSuggestions(list.map(r => ({ ...r, _suggestId: uid() })));
      setGenerated(true);
    } catch (e) {
      setError(`Couldn't generate: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const current = suggestions[idx];

  const handleSave = () => {
    if (!current) return;
    onSave(current);
    setIdx(i => i + 1);
  };
  const handleDismiss = () => {
    if (!current) return;
    onDismiss(current.name); // dismiss by name since synthetic
    setIdx(i => i + 1);
  };

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()} style={{maxHeight:'90vh'}}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Discover</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          {!generated && !loading && (
            <>
              <p style={{fontSize:14, color:'var(--ink-2)', marginBottom:14, lineHeight:1.5}}>
                Claude reads your favourites, tags, and cuisines, then suggests 5 new recipes that match your taste — but expand your repertoire.
              </p>
              <button className="mp-btn mp-btn-primary" onClick={generate}>
                <Sparkles size={14} /> Show me 5 ideas
              </button>
              {error && <div className="mp-tiny" style={{color:'var(--danger)', marginTop:8}}>{error}</div>}
            </>
          )}

          {loading && (
            <div style={{padding:'3rem 1rem', textAlign:'center'}}>
              <RefreshCw size={28} className="mp-sync-spin" style={{color: 'var(--accent)', marginBottom: 12}} />
              <div style={{fontSize:14, color:'var(--ink-2)'}}>Claude is thinking…</div>
              <div style={{fontSize:11, color:'var(--ink-3)', marginTop:6}}>~30 seconds</div>
            </div>
          )}

          {generated && !current && (
            <div style={{padding:'2rem 1rem', textAlign:'center'}}>
              <div className="mp-display" style={{fontSize:24, marginBottom:8}}>That's all 5 ✨</div>
              <p style={{fontSize:13, color:'var(--ink-2)', marginBottom:14}}>Want some more ideas?</p>
              <div style={{display:'flex', gap:8, justifyContent:'center'}}>
                <button className="mp-btn mp-btn-ghost" onClick={onClose}>Done</button>
                <button className="mp-btn mp-btn-primary" onClick={() => { setGenerated(false); setSuggestions([]); }}>Generate 5 more</button>
              </div>
            </div>
          )}

          {current && (
            <>
              <div className="mp-discovery-counter">{idx + 1} of {suggestions.length}</div>
              <div className="mp-discovery-card">
                <div className="mp-discovery-name">{current.name}</div>
                <div className="mp-discovery-meta">
                  {current.cuisine || 'Recipe'} · {current.time || ''} · serves {current.servings || defaultServings}
                </div>
                {current.tags?.length > 0 && (
                  <div className="mp-tag-row" style={{margin:'10px 0'}}>
                    {current.tags.map(t => <span key={t} className="mp-tag">{t}</span>)}
                  </div>
                )}
                {current.notes && (
                  <p style={{fontSize:13, color:'var(--ink-2)', fontStyle:'italic', margin:'8px 0', padding:'10px', background:'var(--cream)', borderRadius:8}}>
                    {current.notes}
                  </p>
                )}
                <details>
                  <summary style={{fontSize:12, color:'var(--ink-3)', cursor:'pointer', padding:'8px 0'}}>
                    See ingredients & steps
                  </summary>
                  <div style={{padding:'8px 0', fontSize:13}}>
                    <strong style={{fontSize:11, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--ink-3)'}}>Ingredients</strong>
                    <ul style={{margin:'4px 0 10px', paddingLeft:18, color:'var(--ink-2)'}}>
                      {current.ingredients?.map((ing, i) => (
                        <li key={i}>{ing.amount}{ing.unit ? ' ' + ing.unit : ''} {ing.name}</li>
                      ))}
                    </ul>
                    <strong style={{fontSize:11, textTransform:'uppercase', letterSpacing:'0.06em', color:'var(--ink-3)'}}>Steps</strong>
                    <ol style={{margin:'4px 0 0', paddingLeft:18, color:'var(--ink-2)', lineHeight:1.5}}>
                      {current.steps?.map((step, i) => <li key={i} style={{marginBottom:4}}>{step}</li>)}
                    </ol>
                  </div>
                </details>
              </div>
              <div className="mp-discovery-actions">
                <button className="mp-discovery-btn mp-discovery-dismiss" onClick={handleDismiss}>
                  <X size={28} /> Pass
                </button>
                <button className="mp-discovery-btn mp-discovery-save" onClick={handleSave}>
                  <Heart size={28} /> Save it
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// COOK HISTORY CALENDAR SHEET (#4)
// ============================================================
function CookHistorySheet({ recipes, onClose, onOpenRecipe }) {
  const [monthOffset, setMonthOffset] = useState(0); // 0 = current month, -1 = last month
  const now = new Date();
  const viewDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthName = viewDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  // Build flat list of all cooks: [{date, recipe}]
  const allCooks = [];
  recipes.forEach(r => {
    (r.cookLog || []).forEach(entry => {
      allCooks.push({
        date: new Date(entry.date),
        recipe: r,
        rating: entry.rating,
        note: entry.note,
      });
    });
  });

  // Group by date (YYYY-MM-DD)
  const cooksByDay = {};
  allCooks.forEach(c => {
    const key = c.date.toISOString().slice(0, 10);
    if (!cooksByDay[key]) cooksByDay[key] = [];
    cooksByDay[key].push(c);
  });

  // Build calendar grid for the month
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const firstWeekday = (firstDay.getDay() + 6) % 7; // Make Monday = 0
  const daysInMonth = lastDay.getDate();

  // Build cells: leading blanks + days
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const key = date.toISOString().slice(0, 10);
    cells.push({ day: d, date, key, cooks: cooksByDay[key] || [] });
  }

  // Stats for the month
  const monthCooks = Object.entries(cooksByDay).filter(([k]) => k.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`));
  const totalCooks = monthCooks.reduce((sum, [, arr]) => sum + arr.length, 0);
  const daysCooked = monthCooks.length;
  const mostCookedRecipe = (() => {
    const counts = {};
    monthCooks.forEach(([, arr]) => arr.forEach(c => {
      counts[c.recipe.id] = (counts[c.recipe.id] || 0) + 1;
    }));
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (!top) return null;
    return { recipe: recipes.find(r => r.id === top[0]), count: top[1] };
  })();

  // Tap a day to show details
  const [selectedKey, setSelectedKey] = useState(null);
  const selectedCooks = selectedKey ? (cooksByDay[selectedKey] || []) : null;

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()} style={{maxHeight:'90vh'}}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Cook history</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          <div className="mp-cal-nav">
            <button className="mp-icon-btn" onClick={() => setMonthOffset(m => m - 1)}><ChevronLeft size={18} /></button>
            <div className="mp-cal-month">{monthName}</div>
            <button className="mp-icon-btn" disabled={monthOffset === 0} onClick={() => setMonthOffset(m => Math.min(0, m + 1))}><ChevronRight size={18} /></button>
          </div>

          <div className="mp-cal-stats">
            <div className="mp-cal-stat">
              <div className="mp-cal-stat-num">{totalCooks}</div>
              <div className="mp-cal-stat-label">meals cooked</div>
            </div>
            <div className="mp-cal-stat">
              <div className="mp-cal-stat-num">{daysCooked}</div>
              <div className="mp-cal-stat-label">days active</div>
            </div>
            {mostCookedRecipe && (
              <div className="mp-cal-stat" style={{flex:1.5}}>
                <div className="mp-cal-stat-num" style={{fontSize:14}}>{mostCookedRecipe.recipe?.name}</div>
                <div className="mp-cal-stat-label">most cooked ({mostCookedRecipe.count}x)</div>
              </div>
            )}
          </div>

          <div className="mp-cal-grid">
            {['M','T','W','T','F','S','S'].map((d, i) => (
              <div key={i} className="mp-cal-weekday">{d}</div>
            ))}
            {cells.map((cell, i) => {
              if (!cell) return <div key={`b${i}`} className="mp-cal-cell mp-cal-blank" />;
              const hasOver = cell.cooks.length > 0;
              const isToday = cell.key === now.toISOString().slice(0, 10);
              return (
                <button key={cell.key}
                  className={`mp-cal-cell ${hasOver ? 'mp-cal-cell-active' : ''} ${isToday ? 'mp-cal-cell-today' : ''} ${selectedKey === cell.key ? 'mp-cal-cell-selected' : ''}`}
                  onClick={() => hasOver && setSelectedKey(cell.key === selectedKey ? null : cell.key)}
                  disabled={!hasOver}
                >
                  <div className="mp-cal-day-num">{cell.day}</div>
                  {hasOver && <div className="mp-cal-dot-row">
                    {cell.cooks.slice(0, 3).map((_, ci) => <span key={ci} className="mp-cal-dot" />)}
                    {cell.cooks.length > 3 && <span className="mp-tiny" style={{fontSize:9}}>+{cell.cooks.length - 3}</span>}
                  </div>}
                </button>
              );
            })}
          </div>

          {selectedCooks && selectedCooks.length > 0 && (
            <div className="mp-cal-detail">
              <h3 className="mp-aisle-label" style={{marginTop:0}}>{new Date(selectedKey).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
              {selectedCooks.map((c, i) => (
                <div key={i} className="mp-log-entry" onClick={() => { onOpenRecipe(c.recipe.id); onClose(); }} style={{cursor:'pointer'}}>
                  <div className="mp-log-header">
                    <div style={{fontFamily:'Fraunces, serif', fontWeight:500}}>{c.recipe.name}</div>
                    <div className="mp-log-stars">
                      {[1,2,3,4,5].map(n => (
                        <Star key={n} size={11} fill={n <= c.rating ? 'currentColor' : 'none'} style={{color: n <= c.rating ? 'var(--accent)' : 'var(--line)'}} />
                      ))}
                    </div>
                  </div>
                  {c.note && <p style={{fontSize:13, color:'var(--ink-2)', margin:'4px 0 0', fontStyle:'italic'}}>{c.note}</p>}
                </div>
              ))}
            </div>
          )}

          {totalCooks === 0 && (
            <p style={{fontSize:13, color:'var(--ink-3)', fontStyle:'italic', textAlign:'center', marginTop:20}}>
              Nothing cooked yet this month. Hit Cook Mode on a recipe and log it when you're done.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// FRIDGE PHOTO SHEET (#22) — snap a photo, AI identifies items
// ============================================================
function FridgePhotoSheet({ onClose, onAddPantryItems }) {
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [items, setItems] = useState(null);
  const [selectedItems, setSelectedItems] = useState(new Set());

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setItems(null);
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result);
    reader.readAsDataURL(file);
  };

  const analyse = async () => {
    if (!photo) return;
    setLoading(true);
    setError('');
    try {
      // Strip the data URL prefix
      const base64 = photo.split(',')[1];
      const mediaType = photo.match(/data:(image\/[^;]+);/)?.[1] || 'image/jpeg';

      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 700,
          system: 'You identify food ingredients in fridge/pantry photos. Return only what you can clearly see. Use simple ingredient names that match how a home cook would write a shopping list.',
          messages: [{
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: mediaType, data: base64 },
              },
              {
                type: 'text',
                text: `List the food ingredients visible in this photo. Use simple ingredient names (e.g. "milk", "eggs", "cheddar", "spinach"). Skip ambiguous items.

Return ONLY a JSON array of lowercase ingredient names, sorted by approximate quantity (most plentiful first):
["milk", "eggs", "cheddar", "spinach", "butter", "carrots"]

No markdown, no preamble. Maximum 20 items.`,
              },
            ],
          }],
        }),
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = (d.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) throw new Error('parse error');
      const list = JSON.parse(match[0]);
      if (!Array.isArray(list)) throw new Error('not an array');
      setItems(list);
      setSelectedItems(new Set(list)); // all selected by default
    } catch (e) {
      setError(`Couldn't analyse: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleItem = (item) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(item)) next.delete(item); else next.add(item);
      return next;
    });
  };

  const handleAdd = () => {
    onAddPantryItems([...selectedItems]);
    onClose();
  };

  return (
    <div className="mp-sheet mp-sheet-bottom" onClick={onClose}>
      <div className="mp-sheet-content mp-sheet-content-bottom" onClick={e => e.stopPropagation()} style={{maxHeight:'90vh'}}>
        <header className="mp-sheet-header">
          <h3 className="mp-display mp-filter-title">Snap your fridge</h3>
          <button className="mp-back" onClick={onClose}><X size={20} /></button>
        </header>
        <div className="mp-sheet-body">
          <p style={{fontSize:13, color:'var(--ink-2)', marginBottom:14}}>
            Take a photo of your open fridge. Claude will identify what's inside and let you add the items to your pantry in one go.
          </p>

          {!photo && (
            <label className="mp-photo-upload">
              <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} style={{display:'none'}} />
              <Camera size={32} style={{color:'var(--accent)', marginBottom:8}} />
              <div style={{fontWeight:500, fontSize:14}}>Take or upload a photo</div>
              <div className="mp-tiny" style={{marginTop:4, color:'var(--ink-3)'}}>Open your fridge, step back, snap</div>
            </label>
          )}

          {photo && (
            <>
              <img src={photo} alt="Fridge" className="mp-photo-preview" />
              <div style={{display:'flex', gap:8, marginTop:12}}>
                <label className="mp-btn mp-btn-ghost" style={{cursor:'pointer'}}>
                  <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} style={{display:'none'}} />
                  Retake
                </label>
                {!items && (
                  <button className={`mp-btn mp-btn-primary ${loading ? 'mp-btn-disabled' : ''}`} disabled={loading} onClick={analyse}>
                    {loading ? <><RefreshCw size={14} className="mp-sync-spin" /> Analysing…</> : <><Sparkles size={14} /> Identify items</>}
                  </button>
                )}
              </div>
              {error && <div className="mp-tiny" style={{color:'var(--danger)', marginTop:8}}>{error}</div>}
            </>
          )}

          {items && items.length > 0 && (
            <section className="mp-sheet-section" style={{marginTop:18}}>
              <h3 className="mp-aisle-label">Found {items.length} items · {selectedItems.size} selected</h3>
              <p className="mp-tiny" style={{marginTop:4, color:'var(--ink-3)'}}>Tap to deselect anything that's wrong, then add to pantry.</p>
              <div className="mp-tag-row" style={{marginTop:10}}>
                {items.map(item => (
                  <button key={item} className={`mp-pantry-pill ${selectedItems.has(item) ? 'mp-pantry-pill-on' : ''}`} onClick={() => toggleItem(item)}>
                    {item}
                  </button>
                ))}
              </div>
              <div style={{display:'flex', gap:8, marginTop:14}}>
                <button className="mp-btn mp-btn-ghost" onClick={() => { setItems(null); setPhoto(null); }}>Start over</button>
                <button className={`mp-btn mp-btn-primary ${selectedItems.size === 0 ? 'mp-btn-disabled' : ''}`} disabled={selectedItems.size === 0} onClick={handleAdd}>
                  Add {selectedItems.size} to pantry
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

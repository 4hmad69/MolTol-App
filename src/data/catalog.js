import {
  DEFAULT_AREA_NAME,
  createArea,
  createCategory,
  createProduct,
  slugify,
} from './models.js';

const rawCategories = [
  {
    name: 'Atta, Chawal & Grains',
    description: 'Atta, maida, sooji, basmati and sella rice',
    icon: 'barley',
    defaultProductName: 'Atta Chakki (Wheat Flour)',
  },
  {
    name: 'Daalain & Pulses',
    description: 'Daal chana, masoor, mash, moong, chanay',
    icon: 'seed-outline',
    defaultProductName: 'Daal Chana',
  },
  {
    name: 'Cooking Oil & Ghee',
    description: 'Banaspati, desi ghee, cooking oil',
    icon: 'oil',
    defaultProductName: 'Habib Cooking Oil',
  },
  {
    name: 'Sugar, Gur & Sweeteners',
    description: 'Cheeni, gur, shakkar',
    icon: 'spoon-sugar',
    defaultProductName: 'White Sugar (Cheeni)',
  },
  {
    name: 'Dairy & Eggs',
    description: 'Doodh, dahi, paneer, makhan, anday',
    icon: 'cow',
    defaultProductName: 'Fresh Milk (Doodh)',
  },
  {
    name: 'Fresh Vegetables',
    description: 'Sabziyan - aloo, pyaz, tamatar and more',
    icon: 'carrot',
    defaultProductName: 'Aloo (Potato)',
  },
  {
    name: 'Fresh Fruits',
    description: 'Seasonal Pakistani fruits',
    icon: 'food-apple-outline',
    defaultProductName: 'Kela (Banana)',
  },
  {
    name: 'Meat, Chicken & Fish',
    description: 'Beef, mutton, chicken, fish',
    icon: 'food-drumstick-outline',
    defaultProductName: 'Chicken (Broiler, with skin)',
  },
  {
    name: 'Masalay & Spices',
    description: 'Whole and ground spices, masala mixes',
    icon: 'shaker-outline',
    defaultProductName: 'Lal Mirch Powder (Red Chilli)',
  },
  {
    name: 'Chai, Coffee & Beverages',
    description: 'Chai patti, coffee, juices, soft drinks',
    icon: 'cup-outline',
    defaultProductName: 'Tapal Danedar Tea',
  },
  {
    name: 'Bakery, Biscuits & Snacks',
    description: 'Bread, rusk, biscuits, chips',
    icon: 'bread-slice-outline',
    defaultProductName: 'Bread (Double Roti)',
  },
  {
    name: 'Dry Fruits & Nuts',
    description: 'Badam, kaju, pista, khajoor',
    icon: 'peanut-outline',
    defaultProductName: 'Badam (Almonds)',
  },
  {
    name: 'Household & Cleaning',
    description: 'Detergent, dish soap, cleaners, tissue',
    icon: 'spray-bottle',
    defaultProductName: 'Surf Excel Detergent',
  },
  {
    name: 'Personal Care',
    description: 'Soap, shampoo, toothpaste',
    icon: 'bottle-tonic-outline',
    defaultProductName: 'Lux Soap',
  },
  {
    name: 'Frozen & Packaged Foods',
    description: 'Frozen items, noodles, ketchup, pickles',
    icon: 'snowflake',
    defaultProductName: 'Knorr Noodles',
  },
];

const rawAreaNames = [
  'Johar Town',
  'Model Town',
  'Garden Town',
  'Gulberg',
  'Faisal Town',
  'Township',
  'Wapda Town',
  'DHA Lahore',
  'Bahria Town',
  'Iqbal Town',
  'Samanabad',
  'Shadman',
  'Lahore Cantt',
  'Walled City',
];

const rawProducts = [
  ['Atta Chakki (Wheat Flour)', 'Atta, Chawal & Grains', '10 kg'],
  ['Fine Atta (Maida)', 'Atta, Chawal & Grains', '1 kg'],
  ['Sooji (Semolina)', 'Atta, Chawal & Grains', '1 kg'],
  ['Besan (Gram Flour)', 'Atta, Chawal & Grains', '1 kg'],
  ['Super Kernel Basmati Rice', 'Atta, Chawal & Grains', '1 kg'],
  ['Sella Basmati Rice', 'Atta, Chawal & Grains', '1 kg'],
  ['Irri-6 Rice', 'Atta, Chawal & Grains', '1 kg'],
  ['Daliya (Cracked Wheat)', 'Atta, Chawal & Grains', '1 kg'],

  ['Daal Chana', 'Daalain & Pulses', '1 kg'],
  ['Daal Masoor', 'Daalain & Pulses', '1 kg'],
  ['Daal Mash', 'Daalain & Pulses', '1 kg'],
  ['Daal Moong', 'Daalain & Pulses', '1 kg'],
  ['Kabuli Chana (White Chickpeas)', 'Daalain & Pulses', '1 kg'],
  ['Kala Chana (Black Chickpeas)', 'Daalain & Pulses', '1 kg'],
  ['Lobia (Red Beans)', 'Daalain & Pulses', '1 kg'],
  ['Sabut Moong', 'Daalain & Pulses', '1 kg'],

  ['Dalda Banaspati Ghee', 'Cooking Oil & Ghee', '1 kg'],
  ['Habib Cooking Oil', 'Cooking Oil & Ghee', '1 litre'],
  ['Sufi Cooking Oil', 'Cooking Oil & Ghee', '1 litre'],
  ['Eva Cooking Oil', 'Cooking Oil & Ghee', '1 litre'],
  ['Desi Ghee', 'Cooking Oil & Ghee', '1 kg'],
  ['Mustard Oil (Sarson)', 'Cooking Oil & Ghee', '1 litre'],

  ['White Sugar (Cheeni)', 'Sugar, Gur & Sweeteners', '1 kg'],
  ['Gur (Jaggery)', 'Sugar, Gur & Sweeteners', '1 kg'],
  ['Shakkar (Brown Sugar)', 'Sugar, Gur & Sweeteners', '1 kg'],
  ['Honey (Shehad)', 'Sugar, Gur & Sweeteners', '500 g'],

  ['Fresh Milk (Doodh)', 'Dairy & Eggs', '1 litre'],
  ['Olpers Full Cream Milk', 'Dairy & Eggs', '1 litre'],
  ['Nestle MilkPak', 'Dairy & Eggs', '1 litre'],
  ['Dahi (Yogurt)', 'Dairy & Eggs', '1 kg'],
  ['Paneer', 'Dairy & Eggs', '1 kg'],
  ['Makhan (Butter)', 'Dairy & Eggs', '200 g'],
  ['Cream (Malai)', 'Dairy & Eggs', '250 g'],
  ['Eggs (Farm)', 'Dairy & Eggs', 'dozen'],
  ['Eggs (Desi)', 'Dairy & Eggs', 'dozen'],

  ['Aloo (Potato)', 'Fresh Vegetables', '1 kg'],
  ['Pyaz (Onion)', 'Fresh Vegetables', '1 kg'],
  ['Tamatar (Tomato)', 'Fresh Vegetables', '1 kg'],
  ['Lehsan (Garlic)', 'Fresh Vegetables', '1 kg'],
  ['Adrak (Ginger)', 'Fresh Vegetables', '1 kg'],
  ['Hari Mirch (Green Chilli)', 'Fresh Vegetables', '1 kg'],
  ['Bhindi (Okra)', 'Fresh Vegetables', '1 kg'],
  ['Gobi (Cauliflower)', 'Fresh Vegetables', '1 kg'],
  ['Palak (Spinach)', 'Fresh Vegetables', '1 kg'],
  ['Kheera (Cucumber)', 'Fresh Vegetables', '1 kg'],
  ['Gajar (Carrot)', 'Fresh Vegetables', '1 kg'],
  ['Lemon (Nimbu)', 'Fresh Vegetables', '1 kg'],

  ['Kela (Banana)', 'Fresh Fruits', 'dozen'],
  ['Seb (Apple)', 'Fresh Fruits', '1 kg'],
  ['Aam (Mango)', 'Fresh Fruits', '1 kg'],
  ['Malta / Kinnow', 'Fresh Fruits', 'dozen'],
  ['Anaar (Pomegranate)', 'Fresh Fruits', '1 kg'],
  ['Amrood (Guava)', 'Fresh Fruits', '1 kg'],
  ['Tarbooz (Watermelon)', 'Fresh Fruits', '1 kg'],

  ['Chicken (Broiler, with skin)', 'Meat, Chicken & Fish', '1 kg'],
  ['Chicken Boneless', 'Meat, Chicken & Fish', '1 kg'],
  ['Beef (Bara Gosht)', 'Meat, Chicken & Fish', '1 kg'],
  ['Mutton (Chota Gosht)', 'Meat, Chicken & Fish', '1 kg'],
  ['Rahu Fish', 'Meat, Chicken & Fish', '1 kg'],

  ['Lal Mirch Powder (Red Chilli)', 'Masalay & Spices', '200 g'],
  ['Haldi (Turmeric)', 'Masalay & Spices', '200 g'],
  ['Dhania Powder (Coriander)', 'Masalay & Spices', '200 g'],
  ['Zeera (Cumin)', 'Masalay & Spices', '200 g'],
  ['Kali Mirch (Black Pepper)', 'Masalay & Spices', '100 g'],
  ['Garam Masala', 'Masalay & Spices', '100 g'],
  ['Namak (Salt)', 'Masalay & Spices', '800 g'],
  ['Shan Biryani Masala', 'Masalay & Spices', '50 g'],
  ['National Karahi Masala', 'Masalay & Spices', '50 g'],

  ['Tapal Danedar Tea', 'Chai, Coffee & Beverages', '430 g'],
  ['Lipton Yellow Label Tea', 'Chai, Coffee & Beverages', '430 g'],
  ['Vital Tea', 'Chai, Coffee & Beverages', '430 g'],
  ['Nescafe Classic Coffee', 'Chai, Coffee & Beverages', '50 g'],
  ['Rooh Afza', 'Chai, Coffee & Beverages', '800 ml'],
  ['Pakola', 'Chai, Coffee & Beverages', '1.5 litre'],
  ['Mineral Water', 'Chai, Coffee & Beverages', '1.5 litre'],

  ['Bread (Double Roti)', 'Bakery, Biscuits & Snacks', 'large'],
  ['Rusk', 'Bakery, Biscuits & Snacks', 'pack'],
  ['Peek Freans Sooper Biscuits', 'Bakery, Biscuits & Snacks', 'pack'],
  ['Lays Chips', 'Bakery, Biscuits & Snacks', 'pack'],
  ['Kurkure', 'Bakery, Biscuits & Snacks', 'pack'],

  ['Badam (Almonds)', 'Dry Fruits & Nuts', '1 kg'],
  ['Kaju (Cashews)', 'Dry Fruits & Nuts', '1 kg'],
  ['Pista (Pistachios)', 'Dry Fruits & Nuts', '1 kg'],
  ['Khajoor (Dates)', 'Dry Fruits & Nuts', '1 kg'],
  ['Kishmish (Raisins)', 'Dry Fruits & Nuts', '1 kg'],
  ['Chilgoza / Mungfali (Peanuts)', 'Dry Fruits & Nuts', '1 kg'],

  ['Surf Excel Detergent', 'Household & Cleaning', '1 kg'],
  ['Bonus Tristar Detergent', 'Household & Cleaning', '1 kg'],
  ['Vim Dish Wash', 'Household & Cleaning', '500 ml'],
  ['Harpic Toilet Cleaner', 'Household & Cleaning', '500 ml'],
  ['Tissue Paper', 'Household & Cleaning', 'pack'],

  ['Lux Soap', 'Personal Care', 'bar'],
  ['Safeguard Soap', 'Personal Care', 'bar'],
  ['Sunsilk Shampoo', 'Personal Care', '375 ml'],
  ['Colgate Toothpaste', 'Personal Care', 'pack'],

  ['Frozen Peas', 'Frozen & Packaged Foods', '500 g'],
  ['Frozen Paratha', 'Frozen & Packaged Foods', 'pack'],
  ['Knorr Noodles', 'Frozen & Packaged Foods', 'pack'],
  ['National Ketchup', 'Frozen & Packaged Foods', '800 g'],
  ['Mixed Achar (Pickle)', 'Frozen & Packaged Foods', '1 kg'],
];

export const categories = rawCategories.map((category) => createCategory(category));

export const areas = rawAreaNames.map((name) => createArea({ name }));

export const products = rawProducts.map(([name, categoryName, unit]) =>
  createProduct({
    name,
    categoryId: slugify(categoryName),
    unit,
  })
);

export const featuredProductNames = [
  'Atta Chakki (Wheat Flour)',
  'White Sugar (Cheeni)',
  'Habib Cooking Oil',
  'Chicken (Broiler, with skin)',
  'Aloo (Potato)',
  'Pyaz (Onion)',
  'Tamatar (Tomato)',
  'Super Kernel Basmati Rice',
  'Fresh Milk (Doodh)',
];

const categoryById = new Map(categories.map((category) => [category.id, category]));
const areaById = new Map(areas.map((area) => [area.id, area]));
const areaByNameLower = new Map(areas.map((area) => [area.name.toLowerCase(), area]));
const productById = new Map(products.map((product) => [product.id, product]));
const productByNameLower = new Map(products.map((product) => [product.name.toLowerCase(), product]));

export const defaultArea = areaByNameLower.get(DEFAULT_AREA_NAME.toLowerCase()) || areas[0];
export const defaultProduct = productByNameLower.get('atta chakki (wheat flour)') || products[0];

export function getCategoryById(id) {
  return categoryById.get(id) || null;
}

export function getAreaById(id) {
  return areaById.get(id) || null;
}

export function getAreaByName(name) {
  const key = String(name ?? '').trim().toLowerCase();
  return areaByNameLower.get(key) || areaById.get(slugify(key)) || null;
}

export function getProductById(id) {
  return productById.get(id) || null;
}

export function getProductByName(name) {
  const key = String(name ?? '').trim().toLowerCase();
  return productByNameLower.get(key) || productById.get(slugify(key)) || null;
}

export function findProduct(identifier) {
  if (!identifier) {
    return null;
  }
  return getProductById(identifier) || getProductByName(identifier) || null;
}

export function getProductsByCategory(categoryId) {
  return products.filter((product) => product.categoryId === categoryId);
}

export const featuredProducts = featuredProductNames
  .map((name) => getProductByName(name))
  .filter(Boolean);

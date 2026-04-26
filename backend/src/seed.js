const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const foods = [
  { name: 'Dosa', category: 'Indian', cals: 168, pro: 3.9, carbs: 29, fat: 3.7 },
  { name: 'Idli', category: 'Indian', cals: 39, pro: 1.2, carbs: 8, fat: 0.1 },
  { name: 'Vada', category: 'Indian', cals: 97, pro: 2, carbs: 10, fat: 5 },
  { name: 'Samosa', category: 'Indian', cals: 262, pro: 3.5, carbs: 24, fat: 17 },
  { name: 'Chicken Biryani (1 bowl)', category: 'Indian', cals: 348, pro: 16, carbs: 45, fat: 12 },
  { name: 'Paneer Butter Masala (1 bowl)', category: 'Indian', cals: 420, pro: 14, carbs: 15, fat: 35 },
  { name: 'Roti / Chapati', category: 'Indian', cals: 104, pro: 3.1, carbs: 22, fat: 0.4 },
  { name: 'Oatmeal (1 cup)', category: 'Breakfast', cals: 158, pro: 6, carbs: 27, fat: 3.2 },
  { name: 'Chicken Breast (100g)', category: 'Meat', cals: 165, pro: 31, carbs: 0, fat: 3.6 },
  { name: 'White Rice (1 cup)', category: 'Grains', cals: 205, pro: 4.3, carbs: 45, fat: 0.4 },
  { name: 'Brown Rice (1 cup)', category: 'Grains', cals: 216, pro: 5, carbs: 45, fat: 1.8 },
  { name: 'Paneer (100g)', category: 'Dairy', cals: 265, pro: 14, carbs: 3.4, fat: 20 },
  { name: 'Apple', category: 'Fruit', cals: 95, pro: 0.5, carbs: 25, fat: 0.3 },
  { name: 'Banana', category: 'Fruit', cals: 105, pro: 1.3, carbs: 27, fat: 0.4 },
  { name: 'Eggs (2 large)', category: 'Breakfast', cals: 156, pro: 12, carbs: 1.2, fat: 10.6 },
  { name: 'Whey Protein Shake', category: 'Supplements', cals: 120, pro: 24, carbs: 3, fat: 1.5 },
  { name: 'Coca Cola (Can)', category: 'Beverages', cals: 140, pro: 0, carbs: 39, fat: 0, sugar: 39 },
  { name: 'Masala Dosa', category: 'Indian', cals: 300, pro: 5.5, carbs: 45, fat: 10 },
  { name: 'Poha (1 bowl)', category: 'Indian', cals: 250, pro: 4.5, carbs: 40, fat: 8 },
  { name: 'Dal (1 bowl)', category: 'Indian', cals: 150, pro: 9, carbs: 25, fat: 2 },
  { name: 'Chhole Bhature (1 serving)', category: 'Indian', cals: 500, pro: 12, carbs: 60, fat: 25 },
  { name: 'Almonds (100g)', category: 'Snack', cals: 579, pro: 21, carbs: 21, fat: 49 },
  { name: 'Peanut Butter (2 tbsp)', category: 'Condiment', cals: 188, pro: 8, carbs: 6, fat: 16 }
];

async function main() {
  console.log("Seeding Database with massive dataset...");

  // Create a default family / users just for robust testing
  const dummyUser = await prisma.users.upsert({
    where: { email: 'test@family.com' },
    update: {},
    create: {
      email: 'test@family.com',
      password: 'password123',
      name: 'John Test',
      age: 30,
      gender: 'MALE',
      weight: 75,
      height: 180,
      role: 'USER'
    }
  });

  for (const food of foods) {
    let category = await prisma.categories.upsert({
      where: { category_name: food.category },
      update: {},
      create: { category_name: food.category }
    });

    const createdFood = await prisma.food_Items.upsert({
      where: { food_name: food.name },
      update: {},
      create: {
        food_name: food.name,
        category_id: category.category_id,
        nutrition: {
          create: {
            calories: food.cals,
            protein: food.pro,
            carbs: food.carbs,
            fat: food.fat,
            sugar: food.sugar || 0,
            fiber: food.carbs > 10 ? 2 : 0 // rough estimate for missing fiber
          }
        }
      }
    });
    console.log(`Upserted food: ${createdFood.food_name}`);
  }

  console.log("Seeding complete!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

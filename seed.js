const {
  sequelize,
  User,
  Category,
  Restaurant,
  MenuItem,
  RiderLocation,
} = require("./models");
const { v4: uuidv4 } = require("uuid");

async function seed() {
  try {
    await sequelize.sync({ force: false }); // Don't wipe data if it exists
    console.log("Database connected.");

    // 1. Seed Users (Owners & Rider)
    const owner1Id = uuidv4();
    const owner2Id = uuidv4();
    const riderId = uuidv4();

    const usersCount = await User.count();
    if (usersCount === 0) {
      console.log("Seeding Users...");
      await User.bulkCreate([
        {
          id: owner1Id,
          name: "Restaurant Owner",
          email: "owner1@example.com",
          role: "OWNER",
          authProvider: "email",
          passwordHash: "111111",
        },
        {
          id: owner2Id,
          name: "Another Owner",
          email: "owner2@example.com",
          role: "OWNER",
          authProvider: "email",
          passwordHash: "111111",
        },
        {
          id: riderId,
          name: "Default Rider",
          email: "rider@example.com",
          role: "RIDER",
          authProvider: "email",
          passwordHash: "111111",
        },
      ]);

      // Seed Rider Location
      await RiderLocation.create({
        riderId: riderId,
        latitude: 37.7749,
        longitude: -122.4194,
        isAvailable: true,
        lastUpdated: new Date(),
      });
    }

    // 2. Seed Categories
    const categoriesData = [
      {
        name: "Pizza",
        imageUrl:
          "https://images.vexels.com/content/136312/preview/logo-pizza-fast-food-d65bfe.png",
      },
      {
        name: "Fast Food",
        imageUrl:
          "https://www.pngarts.com/files/3/Fast-Food-Free-PNG-Image.png",
      },
      {
        name: "Beverages",
        imageUrl:
          "https://www.pngfind.com/pngs/m/172-1729150_alcohol-drinks-png-mojito-drink-transparent-png.png",
      },
      {
        name: "Desserts",
        imageUrl:
          "https://img.freepik.com/premium-psd/isolated-cake-style-png-with-white-background-generative-ia_209190-251177.jpg",
      },
      {
        name: "Healthy Food",
        imageUrl:
          "https://png.pngtree.com/png-clipart/20190516/original/pngtree-healthy-food-png-image_3776802.jpg",
      },
      {
        name: "Asian Cuisine",
        imageUrl:
          "https://e7.pngegg.com/pngimages/706/98/png-clipart/japanese-cuisine-chinese-cuisine-vietnamese-cuisine-asian-cuisine-dish-cooking-leaf-vegetable-food.png",
      },
      {
        name: "Burger",
        imageUrl:
          "https://png.pngtree.com/png-vector/20231016/ourmid/pngtree-burger-food-png-free-download-png-image_10199386.png",
      },
    ];

    let categoryMap = {}; // name -> id
    const catCount = await Category.count();
    if (catCount === 0) {
      console.log("Seeding Categories...");
      for (const cat of categoriesData) {
        const newCat = await Category.create({ ...cat, id: uuidv4() });
        categoryMap[cat.name] = newCat.id;
      }
    } else {
      const cats = await Category.findAll();
      cats.forEach((c) => (categoryMap[c.name] = c.id));
    }

    // 3. Seed Restaurants
    const restCount = await Restaurant.count();
    if (restCount === 0) {
      console.log("Seeding Restaurants...");

      // Helper to create restaurant
      const createRest = async (
        name,
        address,
        lat,
        lon,
        catName,
        img,
        owner,
      ) => {
        const rest = await Restaurant.create({
          id: uuidv4(),
          ownerId: owner,
          name,
          address,
          latitude: lat,
          longitude: lon,
          categoryId: categoryMap[catName],
          imageUrl: img,
        });
        return rest.id;
      };

      const pizzaRestId = await createRest(
        "Pizza Palace",
        "123 Main St, New York, NY",
        40.712776,
        -74.005978,
        "Pizza",
        "https://www.marthastewart.com/thmb/3N-0cJgJfLDyytnCehJd4aVgHJw=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/white-pizza-172-d112100_horiz-c868dcf28ed44b21af90f11797d6d7d6.jpgitokKoRSmCVm",
        owner1Id,
      );
      const burgerRestId = await createRest(
        "Burger Haven",
        "456 Elm St, Los Angeles, CA",
        40.712776,
        -74.005979,
        "Fast Food",
        "https://imageproxy.wolt.com/mes-image/43bb7be3-03c2-4337-9d52-99cba2b1650d/85493202-0013-44f0-b7c1-59262d53e9ff",
        owner1Id,
      );
      await createRest(
        "Dessert Delight",
        "789 Pine St, Chicago, IL",
        40.712776,
        -74.005973,
        "Desserts",
        "https://static.vecteezy.com/system/resources/previews/032/160/853/large_2x/mouthwatering-dessert-heaven-a-tray-of-assorted-creamy-delights-ai-generated-photo.jpg",
        owner1Id,
      );
      await createRest(
        "Healthy Bites",
        "321 Oak St, Miami, FL",
        40.712776,
        -74.005974,
        "Healthy Food",
        "https://i2.wp.com/www.downshiftology.com/wp-content/uploads/2019/04/Cobb-Salad-main.jpg",
        owner1Id,
      );
      await createRest(
        "Sushi Express",
        "654 Maple St, Seattle, WA",
        40.712776,
        -74.005976,
        "Asian Cuisine",
        "https://tb-static.uber.com/prod/image-proc/processed_images/87baf961b666795ea98160dc3b1d465c/fb86662148be855d931b37d6c1e5fcbe.jpeg",
        owner1Id,
      );
      await createRest(
        "Coffee Corner",
        "987 Cedar St, San Francisco, CA",
        40.712776,
        -74.005977,
        "Beverages",
        "https://insanelygoodrecipes.com/wp-content/uploads/2020/07/Cup-Of-Creamy-Coffee.png",
        owner1Id,
      );

      // 4. Seed Menu Items
      console.log("Seeding Menu Items...");
      const createItem = async (restId, name, desc, price, img) => {
        await MenuItem.create({
          id: uuidv4(),
          restaurantId: restId,
          name,
          description: desc,
          price,
          imageUrl: img,
          isAvailable: true,
        });
      };

      // Pizza Menu
      await createItem(
        pizzaRestId,
        "Margherita Pizza",
        "Classic cheese pizza with fresh basil",
        12.99,
        "https://foodbyjonister.com/wp-content/uploads/2020/01/pizzadough18.jpg",
      );
      await createItem(
        pizzaRestId,
        "Pepperoni Pizza",
        "Pepperoni, mozzarella, and marinara sauce",
        14.99,
        "https://www.cobsbread.com/us/wp-content//uploads/2022/09/Pepperoni-pizza-850x630-1.png",
      );
      await createItem(
        pizzaRestId,
        "Veggie Supreme",
        "Loaded with bell peppers, onions, and olives",
        13.99,
        "https://www.thecandidcooks.com/wp-content/uploads/2022/07/california-veggie-pizza-feature.jpg",
      );

      // Burger Menu
      await createItem(
        burgerRestId,
        "Classic Cheeseburger",
        "Juicy beef patty with cheddar cheese",
        10.99,
        "https://rhubarbandcod.com/wp-content/uploads/2022/06/The-Classic-Cheeseburger-1.jpg",
      );
      await createItem(
        burgerRestId,
        "Veggie Burger",
        "Grilled veggie patty with avocado",
        9.99,
        "https://www.foodandwine.com/thmb/pwFie7NRkq4SXMDJU6QKnUKlaoI=/1500x0/filters:no_upscale():max_bytes(150000):strip_icc()/Ultimate-Veggie-Burgers-FT-Recipe-0821-5d7532c53a924a7298d2175cf1d4219f.jpg",
      );
    }

    console.log("✅ Seeding completed.");
  } catch (e) {
    console.error("Seeding failed:", e);
  } finally {
    process.exit();
  }
}

seed();

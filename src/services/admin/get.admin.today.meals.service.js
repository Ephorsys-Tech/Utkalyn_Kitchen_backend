
import Subscription from "../../model/subscription.model.js";

const BUSINESS_TIMEZONE = "Asia/Kolkata";

const getTodayDateString = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: BUSINESS_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const dateParts = Object.fromEntries(
        parts.map(({ type, value }) => [type, value])
    );

    return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
};

const getTodayDateRange = (dateString) => {
    const [year, month, day] = dateString.split("-").map(Number);

    // Asia/Kolkata is UTC+05:30.
    const startDate = new Date(
        Date.UTC(year, month - 1, day, 0, 0, 0) - 330 * 60 * 1000
    );

    const endDate = new Date(
        Date.UTC(year, month - 1, day + 1, 0, 0, 0) - 330 * 60 * 1000 - 1
    );

    return { startDate, endDate };
};

const createMealCount = () => ({
    total: 0,
    veg: 0,
    nonVeg: 0,
});

const addMeal = (mealCount, foodPreference) => {
    mealCount.total += 1;

    if (foodPreference === "veg") {
        mealCount.veg += 1;
    } else if (foodPreference === "nonVeg") {
        mealCount.nonVeg += 1;
    }
};

const getAdminTodayMealsService = async () => {
    const today = getTodayDateString();
    const { startDate, endDate } = getTodayDateRange(today);

    const subscriptions = await Subscription.find({
        status: "active",
        startDate: { $lte: endDate },
        currentEndDate: { $gte: startDate },
    })
        .select(
            "customerId packageSnapshot foodPreference startDate currentEndDate skippedDates"
        )
        .lean();

    const result = {
        date: today,
        timezone: BUSINESS_TIMEZONE,
        totalSubscriptions: 0,
        skippedSubscriptions: 0,
        lunch: createMealCount(),
        dinner: createMealCount(),
    };

    subscriptions.forEach((subscription) => {
        const skippedDates = Array.isArray(subscription.skippedDates)
            ? subscription.skippedDates
            : [];

        // Exclude subscriptions skipped for today.
        const isSkippedToday = skippedDates.some((date) => {
            if (date instanceof Date) {
                return new Intl.DateTimeFormat("en-CA", {
                    timeZone: BUSINESS_TIMEZONE,
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                }).format(date) === today;
            }

            return String(date).slice(0, 10) === today;
        });

        if (isSkippedToday) {
            result.skippedSubscriptions += 1;
            return;
        }

        // Read data from the individual subscription.
        const mealPreference =
            subscription.packageSnapshot?.mealPreference;

        const foodPreference =
            subscription.foodPreference;

        if (!["veg", "nonVeg"].includes(foodPreference)) {
            return;
        }

        const hasLunch =
            mealPreference === "both" ||
            mealPreference === "lunch";

        const hasDinner =
            mealPreference === "both" ||
            mealPreference === "dinner";

        if (!hasLunch && !hasDinner) {
            return;
        }

        result.totalSubscriptions += 1;

        if (hasLunch) {
            addMeal(result.lunch, foodPreference);
        }

        if (hasDinner) {
            addMeal(result.dinner, foodPreference);
        }
    });

    result.totalMeals =
        result.lunch.total + result.dinner.total;

    return result;
};

export default getAdminTodayMealsService;

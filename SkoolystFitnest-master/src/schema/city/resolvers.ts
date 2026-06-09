import Context from '../context';

export default {
    Query: {
        cities(root: any, {countryId}: any, context: Context) {
            return context.city.getCities(countryId);
        },
        authCities(root: any, {},context: Context) {
            return context.city.authCities();
        },
    }
};

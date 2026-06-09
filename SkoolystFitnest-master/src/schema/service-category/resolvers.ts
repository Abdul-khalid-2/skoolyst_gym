export default {
    Query: {
        serviceCategories(root: any, {paging, params}: any, context: any) {
            return context.serviceCategory.getAll(paging, params);
        },
    }
}
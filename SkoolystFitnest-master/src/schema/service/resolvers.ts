import Context from "../context";

export default {
    Service: {
        serviceCategoryId({serviceCategoryIds}: any, args: any, context: Context) {
            return serviceCategoryIds ? serviceCategoryIds[0] : null;
        },
    },
    Query: {
        service(root: any, {id}: any, context: Context) {
            return context.service.show(id);
        },
        services(root: any, {paging, params}: any, context: Context) {
            return context.service.getAll(paging, params);
        },
    },
    Mutation: {
        saveService(root: any, {input}: any, context: Context) {
            return context.service.save(input);
        },
    },
};

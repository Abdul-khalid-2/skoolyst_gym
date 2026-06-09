export default {
  BrandAdmin: {
    brand({ brandId }: any, args: any, context: any) {
      return context.brand.getById(brandId);
    },
    admin({ adminId }: any, args: any, context: any) {
      return context.admin.getById(adminId);
    },
    createdBy({ createdById }: any, args: any, context: any) {
      return context.admin.getById(createdById);
    },
    lastUpdatedBy({ lastUpdatedById }: any, args: any, context: any) {
      return context.admin.getById(lastUpdatedById);
    },
  },
  Query: {
    brandAdmin(root: any, { id }: any, context: any) {
      return context.brandAdmin.getById(id);
    },
    brandAdmins(root: any, { paging, params }: any, context: any) {
      return context.brandAdmin.getAll(paging, params);
    },
  },
  Mutation: {
    saveBrandAdmin(root: any, { input }: any, context: any) {
      return context.brandAdmin.save(input);
    },
    saveBrandsAdminsTable(root: any, { brandId, input }: any, context: any) {
      return context.brandAdmin.saveTable(brandId, input);
    },
  },
};

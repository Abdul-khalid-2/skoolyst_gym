import Context from '../context';

export default {
    Admin: {
        fullName({firstName, lastName}: any, args: any) {
            return (firstName.trim() + ' ' + (lastName || '')).trim();
        },
        phone({ phoneCode, phoneNumber }:any) {
            return (`+${phoneCode}${phoneNumber}`);
        },
    },
    Query: {
        admin(root: any, {id}: any, context: Context) {
            return context.admin.show(id);
        },
        admins(root: any, { paging, params }: any, context: Context) {
            return context.admin.index(paging, params);
        },
        async adminByEmail(root: any, { email }: any, context: Context) {
            return context.admin.adminByEmail(email);
        },
    },
    Mutation: {
        saveAdmin(root: any, { input }: any, context: Context) {
          return context.admin.save(input);
        },
        // toggleAdminStatus(root: any, { input }: any, context: Context) {
        //   return context.admin.toggleAdminStatus(input);
        // },
        // resetAdminPassword(root: any, { input }: any, context: Context) {
        //   return context.admin.resetAdminPassword(input);
        // },
        // saveAdminV2(root: any, { input }: any, context: Context) {
        //   return context.admin.saveAdminV2(input);
        // },
        // saveAdminPhoto(root: any, { input }: any, context: Context) {
        //   return context.admin.saveAdminPhoto(input);
        // },
    },
};

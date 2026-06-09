import Context from '../context';
import {basePath, STORAGE, UPLOAD_DIR} from "../../shared/config";

export default {
    Brand: {
        phone({ phoneCode, phoneNumber }:any) {
            return (`+${phoneCode}${phoneNumber}`);
        },
        imageUrl({logo}:any) {
            if(!logo) return '';
            return process.env.STORAGE === STORAGE.S3 ? `${process.env.AWS_S3_URL}${UPLOAD_DIR.BRANDS}${logo}` : basePath+'/uploads'+UPLOAD_DIR.BRANDS+logo;
        },
    },
    Query: {
        brand(root: any, {id}: any, context: Context) {
            return context.brand.show(id);
        },
        brands(root: any, {paging, params}: any, context: Context) {
            return context.brand.index(paging, params);
        },
        // brandsList(root: any, {paging, params}: any, context: Context) {
        //     return context.brand.brandsList(paging, params);
        // },
        // authorizedBrands(root: any, {paging, params}: any, context: Context) {
        //     return context.brand.authorizedBrands(paging, params);
        // },
    },
    Mutation: {
        createBrand(root: any, {input}: any, context: Context) {
            return context.brand.save(input);
        },
        updateBrand(root: any, {input}: any, context: Context) {
            return context.brand.save(input);
        },
        updateBrandStatus(root: any, {input}: any, context: Context) {
            return context.brand.updateBrandStatus(input);
        },
        triggerAllBrandsEvents(root: any, args: any, context: Context) {
            //return context.brand.triggerAllBrandsEvents();
        },
    },
};

import Context from '../context';
import {basePath, STORAGE, UPLOAD_DIR} from "../../shared/config";

export default {
    Gym: {
        phone({ phoneCode, phoneNumber }:any) {
            return (`+${phoneCode}${phoneNumber}`);
        },
        imageUrl({logo}:any) {
            if(!logo) return '';
            return process.env.STORAGE === STORAGE.S3 ? `${process.env.AWS_S3_URL}${UPLOAD_DIR.GYMS}${logo}` : basePath+'/uploads'+UPLOAD_DIR.GYMS+logo;
        },
    },
    Query: {
        gym(root: any, {id}: any, context: Context) {
            return context.gym.show(id);
        },
        gyms(root: any, { paging, params }: any, context: Context) {
            return context.gym.index(paging, params);
        }
    },
    Mutation: {
        createGym(root: any, {input}: any, context: Context) {
            return context.gym.save(input);
        },
        updateGym(root: any, {input}: any, context: Context) {
            return context.gym.save(input);
        },
        saveGymOptions(root: any, {input}: any, context: Context) {
            return context.gym.saveGymOptions(input);
        },
        saveGymStatuses(root: any, {input}: any, context: Context) {
            return context.gym.saveGymStatuses(input);
        },
    }
};

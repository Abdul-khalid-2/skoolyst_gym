import { basePath, STORAGE, UPLOAD_DIR } from '../../shared/config';
import Context from '../context';
import moment from "moment";

export default {
    Customer: {
        fullName({ firstName, middleName,  lastName }: any, args: any, context: Context) {
            return (`${firstName}${middleName ? " " + middleName + " " : " "}${lastName ? " " + lastName + " " : " "}`).replace('  ',' ').trim();
        },
        phone({ phoneCode, phoneNumber }:any) {
            return (`+${phoneCode}${phoneNumber}`);
        },
        dob({ dob }: any, args: any, context: Context) {
            return dob ? moment(dob).format('YYYY-MM-DD') : null
        },
        linkedCustomers({ linkedCustomers }: any, args: any, context: Context) {
            return linkedCustomers || []
        },
        imageUrl({photo}:any) {
            if(!photo) return '';
            return process.env.STORAGE === STORAGE.S3 ? `${process.env.AWS_S3_URL}${UPLOAD_DIR.CUSTOMERS}${photo}` : basePath+'/uploads'+UPLOAD_DIR.CUSTOMERS+photo;
        },
    },
    Query: {
        customer(root: any, { id }: any, context: Context) {
            return context.customer.show(id);
        },
        customers(root: any, { paging, params }: any, context: Context) {
            return context.customer.getAll(paging, params);
        }
    },
    Mutation: {
        convertLeadToCustomer(root: any, { input }: any, context: Context) {
            return context.customer.convertLeadToCustomer(input);
        },
        updateCustomer(root: any, { input }: any, context: Context) {
            return context.customer.update(input);
        },
    },
};

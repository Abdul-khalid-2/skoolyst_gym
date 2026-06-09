import { find } from 'lodash';
import Context from '../context';
import { GFP_Questions } from './enum';
import moment from 'moment';

export default {
    Lead: {
        fullName({ firstName, middleName,  lastName }: any, args: any, context: Context) {
            return (`${firstName}${middleName ? " " + middleName + " " : " "}${lastName ? " " + lastName + " " : " "}`).replace('  ',' ').trim();
        },
        phone({ phoneCode, phoneNumber }:any) {
            return (`+${phoneCode}${phoneNumber}`);
        },
        dob({ dob }: any, args: any, context: Context) {
            return dob ? moment(dob).format('YYYY-MM-DD') : null
        },
        gfpHealth({ gfpHealth }: any, args: any, context: Context) {
            gfpHealth = gfpHealth || {};
            for (let i = 0; i < GFP_Questions.length; i++) {
                const findRealAnswer = find(gfpHealth.answers, (a: any) => GFP_Questions[i].name === a.name);
                GFP_Questions[i].multiSelectVal = findRealAnswer ? findRealAnswer.multiSelectVal : [];
                GFP_Questions[i].stringVal = findRealAnswer ? findRealAnswer.stringVal : null;
            }
            gfpHealth.answers = GFP_Questions;
            return gfpHealth;
        },
    },
    Query: {
        lead(root: any, { id }: any, context: Context) {
            return context.lead.show(id);
        },
        leads(root: any, { paging, params }: any, context: Context) {
            return context.lead.getAll(paging, params);
        }
    },
    Mutation: {
        addLead(root: any, { input }: any, context: Context) {
            return context.lead.save(input);
        },
        updateLead(root: any, { input }: any, context: Context) {
            return context.lead.update(input);
        },
        deleteLead(root: any, { id }: any, context: Context) {
            return context.lead.deleteLead(id);
        },
        // convertLeadChildToParent(root: any, { input }: any, context: Context) {
        //     return context.lead.convertLeadChildToParent(input);
        // },
        // convertLeadParentToChild(root: any, { input }: any, context: Context) {
        //     return context.lead.convertLeadParentToChild(input);
        // },
    },
};

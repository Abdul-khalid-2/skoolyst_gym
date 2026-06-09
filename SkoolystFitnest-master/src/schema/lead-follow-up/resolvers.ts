import { FollowUpError, FollowUpType } from "./enum";

import Context from "../context";

export default {

    Query: {
        leadFollowUps(root: any, { paging, params }: any, context: Context) {
            return context.lead.getAllFollowUps(paging, params);
        },
    },

    Mutation: {
        // deleteFollowUp(root: any, { id, type }: any, context: Context) {
        //     let errorMessage = "";
        //     let error: string;
        //     let status = false;
        //
        //     // check followup type :
        //     switch (type) {
        //         case FollowUpType.CALL:
        //             return context.leadCall.delete(id);
        //         case FollowUpType.TASK:
        //             return context.leadTask.delete(id);
        //         case FollowUpType.APPOINTMENT:
        //             return context.leadAppointment.delete(id);
        //         case FollowUpType.NOTE:
        //             return context.leadNote.delete(id);
        //         case FollowUpType.EMAIL:
        //             errorMessage = "Emails can't be deleted!";
        //             error = FollowUpError.IMPOSSIBLE_OPERATION;
        //             break;
        //         case FollowUpType.NOTIFICATION:
        //             errorMessage = "Notifications can't be deleted!";
        //             error = FollowUpError.IMPOSSIBLE_OPERATION;
        //             break;
        //         default:
        //             errorMessage = "The type of the followup isn't valid!";
        //             error = FollowUpError.INVALID_FOLLOWUP_TYPE;
        //     }
        //
        //     return { status, error, errors: [error], errorMessage };
        // },
    },
};

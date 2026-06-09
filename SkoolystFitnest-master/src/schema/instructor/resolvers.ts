import Money from './../../shared/lib/currency';

import {sortBy} from 'lodash';
import Context from '../context';
import moment from "moment";
import {basePath, UPLOAD_DIR} from "../../shared/config";

export default {
    Instructor: {
        fullName({ firstName, lastName }:any) {
            return (`${firstName} ${lastName}`).trim();
        },
        phone({ phoneCode, phoneNumber }:any) {
            return (`+${phoneCode}${phoneNumber}`);
        },
        dob({ dob }: any, args: any, context: Context) {
            return dob ? moment(dob).format('YYYY-MM-DD') : null
        },
        photo({photo}:any) {
            return photo ? basePath+'/uploads'+UPLOAD_DIR.INSTRUCTORS+photo : null;
        },
        // brand({ brandId }: any, args: any, context: Context) {
        //   return context.brand.getById(brandId);
        // },
        // gym({ gymId }: any, args: any, context: Context) {
        //   return context.gym.getById(gymId);
        // },
        async sessions({id}: any, args: any, context: Context) {
            return sortBy(await context.instructorSession.loaders.getInstructorSessionsByInstructorId.load(id), [
                'day',
                'openTime',
            ]);
        },
        // async availableSessions({ id, countryId }: any, { forDate }: any, context: Context) {
        //   return sortBy(await context.instructorSession.availableSessions(id, forDate, countryId), ['day', 'openTime']);
        // },
        specialities({id}: any, args: any, context: Context) {
            return context.assignedInstructorSpeciality.getSpecialitiesByInstructorId(id);
        },
        serviceDetails({services}: any, args: any, context: Context) {
            return context.service.servicesByIds(services);
        },
        lowestServiceCost({services}: any, args: any, context: Context) {
            return context.service.lowestServiceCostPerServicesIds(services);
        },
        unBookedSlots({id}: any, args: any, context: Context) {
            return context.instructor.unBookedSlots(id, context.customerId);
        },
        async perSessionAmountLabel({countryId, perSessionAmount}: any, args: any, context: Context) {
            const country = await context.country.getById(countryId);
            const currency = country.currency;
            return new Money(
                perSessionAmount,
                currency.decimalPlace,
                currency.lowestDenomination,
                currency.code
            ).toCurrencyLabel();
        },
    },
    InstructorLight: {
        lowestServiceCost({services}: any, args: any, context: Context) {
            return context.service.lowestServiceCostPerServicesIds(services);
        },
    },
    Query: {
        instructor(root: any, {id}: any, context: Context) {
            return context.instructor.show(id);
        },
        instructorById(root: any, {id}: any, context: Context) {
            return context.instructor.getById(id);
        },
        instructorByEmail(root: any, {email}: any, context: Context) {
            return context.instructor.loaders.getByEmail.load(email);
        },
        async instructorAvailableSessions(root: any, {instructorId, forDate, timeZoneIdentifier}: any, context: Context) {
            return {
                list: sortBy(
                    await context.instructorSession.instructorAvailableSessions(instructorId, forDate, timeZoneIdentifier),
                    ['day', 'openTime']
                ),
            };
        },
        instructors(root: any, {paging, params}: any, context: Context) {
            return context.instructor.index(paging, params);
        },
        authorizedInstructors(root: any, {paging, params}: any, context: Context) {
            return context.instructor.authorizedInstructors(paging, params);
        },
        nearByPersonalTrainers(root: any, {paging, params}: any, context: Context) {
            return context.instructor.nearByPersonalTrainers(paging, params);
        },
        instructorFavouriteInstructors(root: any, {instructorId}: any, context: Context) {
            return context.instructor.instructorFavouriteInstructors(instructorId);
        },
        privateCoaches(root: any, {countryId, paging, params}: any, context: Context) {
            return context.instructor.privateCoaches(countryId, paging, params);
        },
        privateCoachInvoice(root: any, {input}: any, context: Context) {
            if (!Array.isArray(input)) {
                input = [input];
            }
            return context.instructor.invoice(input);
        },
        instructorListOfClients(root: any, {paging, instructorId}: any, context: Context) {
            return context.instructor.instructorListOfClients(paging, instructorId);
        },
        getInstructorsBySessionContract(root: any, {params}: any, context: Context) {
            return context.instructor.getInstructorsBySessionContract(params);
        },
    },
    Mutation: {
        saveInstructor(root: any, {input}: any, context: Context) {
            return context.instructor.save(input);
        },
        // registerInstructor(root: any, {input}: any, context: Context) {
        //     return context.instructor.registerInstructor(input);
        // },
        createTempInstructor(root: any, {input}: any, context: Context) {
            return context.instructor.createTempInstructor(input);
        },
        // saveInstructorMobile(root: any, {input}: any, context: Context) {
        //     return context.instructor.saveInstructorMobile(input);
        // },
        // saveInstructorPasswordMobile(root: any, {input}: any, context: Context) {
        //     return context.instructor.saveInstructorPasswordMobile(input);
        // },
        saveInstructorStatusUpdate(root: any, {input}: any, context: Context) {
            return context.instructor.save(input);
        },
        saveInstructorCoverPhotoUpdate(root: any, {input}: any, context: Context) {
            return context.instructor.saveInstructorCoverPhotoUpdate(input);
        },
        markInstructorOnline(root: any, {id}: any, context: Context) {
            return context.instructor.changeInstructorOnlineStatus(id, true);
        },
        markInstructorFavouriteByInstructor(root: any, {favouriteInstructorId}: any, context: Context) {
            return context.instructor.markInstructorFavouriteByInstructor(context.instructorId, favouriteInstructorId, true);
        },
        unMarkInstructorFavouriteByInstructor(root: any, {favouriteInstructorId}: any, context: Context) {
            return context.instructor.markInstructorFavouriteByInstructor(context.instructorId, favouriteInstructorId, false);
        },
        markInstructorOffline(root: any, {id}: any, context: Context) {
            return context.instructor.changeInstructorOnlineStatus(id, false);
        },
        // syncInstructorsWithFirebase(root: any, args: any, context: Context) {
        //     return context.instructor.syncInstructorsWithFirebase();
        // },
        triggerAllInstructorEvents(root: any, args: any, context: Context) {
            return context.instructor.triggerAllInstructorEvents();
        },
    },
};

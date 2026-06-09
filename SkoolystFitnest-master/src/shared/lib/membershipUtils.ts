import {HasMembershipInput, MembershipStatus} from "../../schema/membership/enum";
import {
    GetMembershipCodeInput,
    GymsWithChampionMembers,
    IHasMembershipQueryResponseData
} from "../../schema/membership/interfaces";
import {Membership} from "../../database/entity/Membership";
import {PaymentPlanInterval} from "../../schema/payment-plan/enum";
import Context from "../../schema/context";
import {DataSource,In,LessThanOrEqual,MoreThanOrEqual,Not,Brackets} from "typeorm";
import moment from "moment";
import camelcaseKeys from 'camelcase-keys';
import {first, isEmpty, uniq} from 'lodash';
import crypto from "crypto";
import {ChampionType} from "../../schema/membership-plan/enum";
import {Brand} from "../../database/entity/Brand";
import {membershipActiveStatuses} from "./util";
import {LeadCustomerDuplicate} from "../../database/entity/LeadCustomerDuplicate";
import {Gym} from "../../database/entity/Gym";
import {FrozenStatus} from "../../schema/frozen-membership/enum";
import {DashboardStatsInput} from "../../schema/admin/interfaces";

export default class MembershipUtils {

    context:Context
    connection:DataSource
    constructor(connection:DataSource, context: Context) {
        this.context = context
        this.connection = connection
    }

    async hasMembership(input:HasMembershipInput):Promise<IHasMembershipQueryResponseData> {
        let {customerId, gymId, excludeId}:any = input
        const forDate = new Date(input.forDate);
        try {
            const memberships = await this.context.membership.repository.findBy({
                customerId,
                status: In([MembershipStatus.ACTIVE, MembershipStatus.UPCOMING, MembershipStatus.FROZEN]),
                startDate: LessThanOrEqual(forDate),
                endDate: MoreThanOrEqual(forDate),
                ...(excludeId && {
                    id: Not(In(excludeId))
                })
            })

            let member = false;
            if (memberships?.length > 0) {
                memberships.map((mem:any) => {
                    const endDate = this.getMembershipEndDate(mem);
                    if (!endDate || endDate >= forDate) {
                        member = true;
                    }
                });
            }

            if(!member){
              const result = await this.context.membershipUtils.getGymsWithChampionMembers({ gymId, customerId, status:membershipActiveStatuses(), forDate, excludeId })
              if(result.status && result?.data[customerId]){
                member = true;
              }
            }
            return { member };
        } catch (error:any) {
            return { member: false, error: error.message };
        }
    }

    getMembershipEndDate(membership:Membership) {
        let endDate = null;
        if ("endDate" in membership) {
            endDate = membership.endDate;
        }
        if (!endDate) {
            if (membership.recursionDuration && membership.recursionPeriod) {
                endDate = membership.startDate.getTime() + this.getRecursionDays(membership.recursionDuration, membership.recursionPeriod) * 24 * 60 * 60 * 1000;
            }
        }
        return endDate;
    }

    getRecursionDays(recursionDuration: number | null, recursionPeriod: PaymentPlanInterval | null): number {
        recursionDuration = recursionDuration || 0;
        switch (recursionPeriod) {
            case PaymentPlanInterval.DAY:
                return recursionDuration;
            case PaymentPlanInterval.WEEK:
                return recursionDuration * 7;
            case PaymentPlanInterval.MONTH:
                return recursionDuration * 30;
            case PaymentPlanInterval.YEAR:
                return recursionDuration * 365;
            default:
                return recursionDuration;
        }
    }

    async checkRelatedMembershipExists(input:{ startDate:Date, endDate:Date|null, customerId:string, gymId:string, excludeId?:string[]|undefined }){
        const { startDate, endDate, customerId, gymId, excludeId } = input
        let message:string = '', member:boolean = false
        const hasMembershipInStartDate = await this.hasMembership({ gymId, customerId, excludeId, forDate: moment(startDate).format("YYYY-MM-DD")  })
        if(hasMembershipInStartDate.member){
            member = true
            message = `User already has a membership associated with this gym.`
        }
        if(endDate){
            const hasMembershipInEndDate = await this.hasMembership({ gymId, customerId, excludeId, forDate: moment(endDate).format("YYYY-MM-DD")  })
            if(hasMembershipInEndDate.member){
                member = true
                message = `Membership tenure conflicting an existing membership within: ${moment(endDate).format('ll')}.`
            }
        }
        return { member, message }
    }

    async getGymsWithChampionMembers(input:GymsWithChampionMembers) {
        const { gymId, customerId, status, forDate, excludeId } = input
        let _memberships:any = [], customerIds:string[] = [];
        if (customerId) {
            const lcd:LeadCustomerDuplicate[] = await this.context.leadCustomerDuplicate.repository.find({
                where: [{ customerId: customerId },{ duplicateCustomerId: customerId }]
            })
            if(lcd.length > 0){
                customerIds = [first(lcd)!.customerId,...lcd.map((e:any) => e.duplicateCustomerId)]
            }else{
                customerIds = [customerId]
            }
        }
        const gym:Gym = await this.context.gym.repository.findOne({
            relations: ['brand'],
            where: { id: gymId }
        })

        const champAppId = gym.brand.appId
        if (!champAppId) {
            return {status: false, message: `ChampAppId not found for brand: ${gym.brand.id} - ${gym.brand.name}`}
        }

        const memberships = await this.context.membership.repository
            .createQueryBuilder("m")
            .leftJoinAndSelect("m.gym", "gym")
            .leftJoinAndSelect("m.customer", "customer")
            .leftJoinAndSelect("gym.brand", "brand")
            .leftJoinAndSelect("m.membershipPlan", "membershipPlan")
            .where("m.is_champion = :isChampion", { isChampion: true })
            .andWhere(status ? "m.status IN (:...status) " : "1=1", { status })
            .andWhere(customerIds ? "m.customer_id IN (:...customerIds)" : "1=1", { customerIds })
            .andWhere("m.status != :inactiveStatus", { inactiveStatus: MembershipStatus.INACTIVE })
            .andWhere(excludeId ? "m.id NOT IN (:...excludeId)" : "1=1", { excludeId })
            .andWhere(forDate ? "m.start_date <= :forDate" : "1=1", { forDate })
            .andWhere(forDate ? "m.end_date >= :forDate" : "1=1", { forDate })
            .andWhere(new Brackets(qb => {
                qb.where("m.champion_type = :universalType AND m.champ_app_id = :champAppId", { universalType: ChampionType.UNIVERSAL, champAppId })
                    .orWhere(new Brackets(subQb => {
                        subQb.where("m.champion_type = :domesticType AND m.champ_app_id = :champAppId", { domesticType: ChampionType.DOMESTIC, champAppId })
                            .andWhere("gym.brand_id = :brandId", { brandId: gym.brand.id });
                    }))
                    .orWhere(new Brackets(subQb => {
                        subQb.where("m.champion_type = :customType AND m.champ_app_id = :champAppId", { customType: ChampionType.CUSTOM, champAppId })
                            .andWhere(new Brackets(innerQb => {
                                innerQb.where(":gymId = ANY(m.custom_gym_ids)", { gymId: gym.id })
                                    .orWhere("gym.id = :gymId::uuid", { gymId: gym.id });
                            }));
                    }));
            }))
            .select([
                "m",
                "gym.id",
                "brand",
                "customer",
                "membershipPlan.id",
                "membershipPlan.name"
            ])
            .getMany();

        let appIdGymIds: any = {}
        let brandGymIds: any = {}
        for (const membership of memberships) {
            const championMember:any = {
                gymId: membership.gym.id,
                isParent: membership.customer.isParent,
                customerId: membership.customerId,
                parentCustomerId: membership.customer.parentCustomerId,
                associatedGymIds: [],
                membership: {
                    id: membership.id,
                    name: membership.name,
                    status: membership.status,
                    membershipPlan: membership.membershipPlan,
                }
            }
            /**
             * Populate all gyms of linked brands
             * */
            if (membership.championType === ChampionType.UNIVERSAL) {
                const appId = membership.gym.brand.appId
                if (!appIdGymIds[appId]) {
                    const brands = await this.context.brand.repository.find({
                        relations: ['gyms'],
                        where: { appId }
                    })
                    let gyms = []
                    for (const brand of brands) {
                        for (const brandGym of brand.gyms) {
                            gyms.push(brandGym.id)
                        }
                    }
                    appIdGymIds[appId] = gyms
                }
                championMember.associatedGymIds = appIdGymIds[appId].filter((e:string) => e !== membership.gym.id)
            }
            /**
             * Populate gyms of a specific brands
             * */
            else if (membership.championType === ChampionType.DOMESTIC) {
                if (!brandGymIds[gym.brand.id]) {
                    const brand:Brand = await this.context.brand.repository.findOne({
                        relations: ['gyms'],
                        where: {id: gym.brand.id},
                    })

                    brandGymIds[gym.brand.id] = brand.gyms!.map((gym: { id: string }) => gym.id)
                }
                championMember.associatedGymIds = brandGymIds[gym.brand.id].filter((e:string) => e !== membership.gym.id)
            }
            /**
             * Populate semi-domestic gyms
             * */
            else if (membership.championType === ChampionType.CUSTOM) {
                championMember.associatedGymIds = [...membership.customGymIds, gym.id].filter((e:string) => e !== membership.gym.id)
            }
            _memberships.push(championMember)
        }
        return _memberships
    }

    async getMembershipCode(input:GetMembershipCodeInput) {
        let membershipCode:string = '', membership:any
        /**
         * Concat four letters, 2 for brand name and 2 for gym name (if prefix is null).
         * */
        const subCode:string = input.prefix || (this.getFirstTwoLetters(input.brandName) + this.getFirstTwoLetters(input.gymName))

        /**
         * Search most recent record with partially matching similar sub-code.
         * */
        const memberships = camelcaseKeys(
            await this.connection.manager.query(
                `SELECT * FROM public."memberships" WHERE "membership_code" ~ '^${subCode}[0-9][0-9][0-9][0-9][0-9]*$' ORDER BY "membership_code" DESC LIMIT 1`
            )
        );

        if(memberships.length){
            membership = first(memberships)
            let num = parseInt(membership.membershipCode.replace(subCode,''))
            if(Number.isNaN(num)){ throw new Error("Failed to generate unique membership code"); }
            membershipCode = subCode + (num+1)
        }else{
            membershipCode = subCode + '10000'
        }
        return membershipCode
    }

    getFirstTwoLetters (str:string) {
        const arr:any = str.split(' ')
        return (arr.length > 1 ? arr[0][0]+arr[1][0] : arr[0][0]+arr[0][1]).toUpperCase()
    }

    cryptoRandomString = (length: number) => {
        return crypto
            .randomBytes(Math.ceil(length / 2))
            .toString("hex")
            .slice(0, length);
    }

    /**
    * A Cron method.
    * */
    async freeze(){
        const currentDate = moment().format('YYYY-MM-DD')
        const frozenMemberships = await this.context.frozenMembership.repository.createQueryBuilder('fm')
            .innerJoinAndSelect('fm.membership','m')
            .innerJoinAndSelect('fm.freezeType','ft')
            .where('fm.post_freeze_date <= :currentDate', { currentDate })
            .andWhere('fm.status = :fmStatus',{ fmStatus:FrozenStatus.FREEZE })
            .andWhere('m.status = :status', { status: MembershipStatus.ACTIVE })
            .getMany()

        const promises = []
        for (const frozenMembership of frozenMemberships) {
            const { membership, freezeType } = frozenMembership
            frozenMembership.status = FrozenStatus.UNFREEZE
            membership.status = MembershipStatus.FROZEN
            membership.endDate = new Date(moment(membership.endDate).add(freezeType.numberDays, 'days').format('YYYY-MM-DD HH:mm:ss'))
            promises.push(frozenMembership.save())
            promises.push(frozenMembership.membership.save())
        }
        await Promise.all(promises)
    }

    /**
    * A Cron method.
    * */
    async unfreeze(membershipId:string|undefined = undefined){
        const currentDate = moment().format('YYYY-MM-DD')
        const frozenMemberships = await this.context.frozenMembership.repository.createQueryBuilder('fm')
            .innerJoinAndSelect('fm.membership','m')
            .where(membershipId ? 'm.id = :membershipId' : 'fm.unfreeze_date <= :currentDate', {
                currentDate: !membershipId ? currentDate : undefined,
                membershipId: membershipId || undefined,
            })
            .andWhere('fm.status = :fmStatus',{ fmStatus:FrozenStatus.UNFREEZE })
            .andWhere('m.status = :status', { status: MembershipStatus.FROZEN })
            .getMany()

        const promises = []
        for (const frozenMembership of frozenMemberships) {
            frozenMembership.status = FrozenStatus.INACTIVE
            frozenMembership.membership.status = MembershipStatus.ACTIVE
            if(membershipId){
                const differenceInDays = moment(currentDate).diff(moment(frozenMembership.freezeDate), 'days');
                if(differenceInDays>=0){
                    const subtract = Math.abs(frozenMembership.freezeNoDays - differenceInDays)
                    frozenMembership.membership.endDate = moment(frozenMembership.membership.endDate).utc(true).subtract(subtract,'days')
                }
            }
            frozenMembership.membership.status = MembershipStatus.ACTIVE
            promises.push(frozenMembership.save())
            promises.push(frozenMembership.membership.save())
        }
        await Promise.all(promises)
    }

    /**
     * A Cron method.
     * */
    async expireMemberships(){
        const query = `UPDATE memberships SET status = '${MembershipStatus.ENDED}' WHERE end_date <= NOW() AND status = '${MembershipStatus.ACTIVE}'`
        return this.connection.manager.query(query)
    }

    /**
     * A Cron method.
     * */
    async activateUpcomingMemberships(){
        const query = `UPDATE memberships SET status = '${MembershipStatus.ACTIVE}' WHERE start_date <= NOW() AND status = '${MembershipStatus.UPCOMING}'`
        return this.connection.manager.query(query)
    }

    /**
     * Dashboard Stats
     * */
    async getGymActiveMembershipsCount(input:DashboardStatsInput): Promise<number>{
        const { start, end, gymId } = input
        return this.context.membership.repository
            .createQueryBuilder('m')
            .where('m.gymId = :gymId', { gymId })
            .andWhere('m.startDate <= :end', { start })
            .andWhere('m.endDate >= :start', { end })
            .andWhere('m.status IN (:...statuses)', { statuses: membershipActiveStatuses() })
            .getCount();
    }

    async bindCustomGymsInMemberships (memberships:any[]) {
        let customGymIds = []
        for (const membership of memberships) {
            if(!isEmpty(membership.customGymIds)){
                customGymIds.push(...membership.customGymIds)
            }
        }

        customGymIds = isEmpty(customGymIds) ? [] : uniq(customGymIds)
        if(!isEmpty(customGymIds)){
            const gyms = await this.context.gym.repository.findBy({id: In(customGymIds)})
            for (const [index, membership] of memberships.entries()) {
                memberships[index].customGyms = []
                if(!isEmpty(membership.customGymIds)){
                    for (const customGymId of membership.customGymIds) {
                        const gym = gyms.find((e:Gym) => e.id === customGymId)
                        memberships[index].customGyms.push(gym)
                    }
                }
            }
        }
        return memberships
    }
}

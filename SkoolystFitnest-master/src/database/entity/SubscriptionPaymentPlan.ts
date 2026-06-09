import {Entity, PrimaryColumn, Column, BaseEntity, Index, ManyToOne, JoinColumn} from 'typeorm';
import { Status } from "./root/enums";
import {Length} from 'class-validator';
import {SubscriptionPlan} from "./SubscriptionPlan";
import {PaymentPlanInterval} from "../../schema/payment-plan/enum";
import {Country} from "./Country";

@Entity({ name: 'subscription_payment_plans' })
export class SubscriptionPaymentPlan extends BaseEntity {
    @PrimaryColumn({type: "uuid"})
    id!: string;

    @Column({ name: 'name' })
    @Length(1, 15)
    name: string;

    @Column('uuid', { name: 'subscription_plan_id' })
    @Index()
    subscriptionPlanId!: string;

    @Column('uuid',{ name: 'country_id', nullable: true })
    countryId!: string | null;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    price: number | null;

    @Column({name: 'currency_symbol', nullable: true})
    currencySymbol?: string;

    @Column({name: 'gym_count', type: 'int'})
    gymCount: number;

    @Column({name: 'membership_count', type: 'int', nullable: true})
    membershipCount?: number | null;

    @Column('int')
    duration: number;

    @Column({
        type: 'enum',
        name: 'billing_cycle',
        enum: PaymentPlanInterval
    })
    billingCycle: PaymentPlanInterval;

    @Column({ default: Status.ACTIVE })
    status: Status;

    @Column({ name: 'grace_period_days', type: 'int', default: 0 })
    gracePeriodDays: number;

    @Column({ nullable: true })
    @Length(1, 80)
    description: string;

    @ManyToOne(() => SubscriptionPlan, (subscriptionPlan:SubscriptionPlan) => subscriptionPlan.subscriptionPaymentPlans, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'subscription_plan_id' })
    subscriptionPlan!: SubscriptionPlan;

    @ManyToOne(() => Country, (country:Country) => country.brands, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'country_id', referencedColumnName: 'id' })
    country!: Country;
}
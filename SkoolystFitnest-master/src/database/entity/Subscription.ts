import {Entity, Column, BaseEntity, Unique, CreateDateColumn, UpdateDateColumn, OneToOne, ManyToOne, PrimaryGeneratedColumn, JoinColumn} from 'typeorm';
import {SubscriptionStatus} from "../../schema/subscription/enum";
import {Brand} from "./Brand";
import {SubscriptionPaymentPlan} from "./SubscriptionPaymentPlan";
import {Length} from "class-validator";
import {PaymentPlanInterval} from "../../schema/payment-plan/enum";
import {PaymentStatus} from "../../schema/root/enum";
import {SubscriptionPlans} from "../../schema/subscription-plan/enum";

@Entity({ name: 'subscriptions' })
export class Subscription extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'name'})
    @Length(1, 15)
    name: string;

    @Column({name: 'type'})
    type: SubscriptionPlans;

    @Column('uuid', { name: 'brand_id' })
    @Unique(['brand_id'])
    brandId!: string;

    @Column('uuid', { name: 'subscription_payment_plan_id' })
    subscriptionPaymentPlanId!: string;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    price: number | null;

    @Column({name: 'currency_symbol', nullable: true})
    currencySymbol?: string;

    @Column({ name: 'expiry_date' })
    expiryDate: Date;

    @Column({ name: 'grace_expiry_date' })
    graceExpiryDate: Date;

    @Column('int')
    duration: number;

    @Column({
        type: 'enum',
        name: 'billing_cycle',
        enum: PaymentPlanInterval
    })
    billingCycle: PaymentPlanInterval;

    @Column({name: 'gym_count', type: 'int'})
    gymCount: number;

    @Column({ name: 'membership_count', type: 'int', nullable: true })
    membershipCount?: number | null;

    @Column({ default: SubscriptionStatus.ACTIVE })
    status: SubscriptionStatus;

    @Column({name: 'payment_status', type: 'enum', enum: PaymentStatus})
    paymentStatus!: PaymentStatus;

    @Column({name: 'pg_status', nullable: true})
    pgStatus!: string;

    @Column({name: 'pg_response', nullable: true})
    pgResponse: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    @UpdateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        onUpdate: 'CURRENT_TIMESTAMP(6)',
        name: 'updated_at',
    })
    updatedAt!: Date;

    /**
     * Relations
     */
    @OneToOne(() => Brand, (brand) => brand.subscription)
    @JoinColumn({ name: 'brand_id', referencedColumnName: 'id' }) // Ensure the correct column is referenced
    brand: Brand;

    @ManyToOne(() => SubscriptionPaymentPlan)
    @JoinColumn({ name: 'subscription_payment_plan_id', referencedColumnName: 'id' })
    subscriptionPaymentPlan: SubscriptionPaymentPlan;
}
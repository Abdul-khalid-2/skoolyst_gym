import {Entity, Column, BaseEntity, Index, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn} from 'typeorm';
import {PaymentStatus} from "../../schema/root/enum";
import {OrderPaymentScheme} from "../../schema/membership/interfaces";
import {Brand} from "./Brand";
import {SubscriptionPaymentPlan} from "./SubscriptionPaymentPlan";

@Entity({ name: 'subscription_payments' })
export class SubscriptionPayment extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column('uuid', {name: 'brand_id', nullable: true})
    @Index()
    brandId!: string;

    @Column('uuid', { name: 'subscription_payment_plan_id' })
    subscriptionPaymentPlanId!: string;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    amount: number | null;

    @Column({name: 'currency_symbol', nullable: true})
    currencySymbol?: string;

    @Column({name: 'transaction_id', nullable: true})
    transactionId?: string; // used for local bank transfer

    @Column({type: 'enum', name: 'payment_scheme', enum: OrderPaymentScheme, nullable: true})
    paymentScheme?: OrderPaymentScheme;

    @Column({name: 'pg_response', nullable: true})
    pgResponse: string;

    @Column({name: 'payment_status', type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING})
    paymentStatus!: PaymentStatus;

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

    @ManyToOne(() => SubscriptionPaymentPlan, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'subscription_payment_plan_id' })
    subscriptionPaymentPlan!: SubscriptionPaymentPlan;

    @ManyToOne(() => Brand, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({ name: 'brand_id' })
    brand!: Brand;
}
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    Index, JoinColumn, ManyToOne
} from 'typeorm';
import {OrderType, PaymentStatus} from "../../schema/root/enum";
import {Admin} from "./Admin";
import {Customer} from "./Customer";

@Entity({name: 'payments'})
export class Payment extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({
        name: 'order_type',
        type: 'enum',
        enum: OrderType,
    })
    @Index()
    orderType!: OrderType;

    @Column({name: 'order_type_action', nullable: true})
    orderTypeAction?: string;

    @Column({name: 'order_id'})
    orderId: string;

    @Column({name: 'invoice_no', nullable: true})
    invoiceNo?: string;

    @Column('uuid', {name: 'customer_id'})
    @Index()
    customerId!: string;

    @Column('decimal', {name: 'subtotal', precision: 16, scale: 3, nullable: true})
    subtotal!: number;

    @Column('decimal', {name: 'amount', precision: 16, scale: 3})
    amount!: number;

    @Column({name: 'payment_status', type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING})
    paymentStatus!: PaymentStatus;

    @Column('decimal', { name: 'discounted_amount', precision: 16, scale: 3, nullable: true })
    discountedAmount?: number;

    @Column('decimal', {name: 'total_tax', precision: 16, scale: 3, nullable: true})
    totalTax!: number;

    @Column('decimal', {name: 'tax_rate', precision: 16, scale: 3, nullable: true})
    taxRate!: number;

    @Column({name: 'currency_code'})
    currencyCode!: string;

    @Column({name: 'currency_symbol'})
    currencySymbol!: string;

    @Column({name: 'is_recurring', default: false})
    isRecurring?: Boolean;

    @Column({name: 'extra_payload', type: 'json', nullable: true})
    extraPayload?: object;

    @Column({name: 'discount_details', type: 'json', nullable: true})
    discountDetails?: object;

    @Column('uuid', {name: 'gym_id', nullable: true})
    gymId?: string;

    @Column({name: 'is_split_payment', default: false})
    isSplitPayment?: Boolean;

    @Column({name: 'is_installment_payment', default: false})
    isInstallmentPayment?: Boolean;

    @Column({name: 'x_app_source', nullable: true})
    @Index()
    xAppSource?: string;

    @Column({name: 'x_app_version', nullable: true})
    xAppVersion?: string;

    @Column({name: 'x_app_os', nullable: true})
    xAppOs?: string;

    @Column({name: 'pg_status', nullable: true})
    pgStatus!: string;

    @Column({name: 'pg_message', nullable: true})
    pgMessage!: string;

    @Column('decimal', {name: 'charge_amount', precision: 16, scale: 3, nullable: true})
    chargeAmount?: number;

    @Column('decimal', {name: 'pending_amount', precision: 16, scale: 3, default: 0.0})
    pendingAmount!: number;

    @Column({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'invoice_date',
    })
    invoiceDate!: Date;

    @Column('uuid', {name: 'created_by_id', nullable: true})
    createdById!: string;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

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

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'created_by_id'})
    createdBy: Admin;

    @ManyToOne(() => Customer)
    @JoinColumn({ name: 'customer_id' })
    customer: Customer;
}

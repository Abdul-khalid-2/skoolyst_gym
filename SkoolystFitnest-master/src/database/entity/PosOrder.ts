import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    Index, ManyToOne, JoinColumn,
} from 'typeorm';
import {Length} from 'class-validator';
import {PosOrderItem} from './PosOrderItem';
import {PaymentStatus} from "../../schema/root/enum";
import {PosOrderStatus} from "../../schema/pos-order/enum";
import {Admin} from "./Admin";
import {Customer} from "./Customer";

@Entity({name: 'pos_orders'})
export class PosOrder extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'short_code'})
    @Length(1, 30)
    shortCode!: string;

    @Column('uuid', {name: 'customer_id', nullable: true})
    @Index()
    customerId!: string;

    @Column('decimal', {name: 'discounted_amount', precision: 16, scale: 3, nullable: true})
    discountedAmount!: number | null;

    @Column('decimal', {name: 'subtotal', precision: 16, scale: 3})
    subtotal!: number;

    @Column('decimal', {name: 'total', precision: 16, scale: 3})
    total!: number;

    @Column('decimal', {name: 'amount_due', precision: 16, scale: 3})
    amountDue!: number;

    @Column('decimal', {name: 'total_tax', precision: 16, scale: 3, default: 0.0})
    totalTax!: number;

    @Column('decimal', {name: 'tax_rate', precision: 16, scale: 3, default: 0.0})
    taxRate!: number;

    @Column({name: 'status', type: 'enum', enum: PosOrderStatus, default: PosOrderStatus.ACTIVE})
    status!: PosOrderStatus;

    @Column({name: 'walkin_customer', default: false})
    walkinCustomer!: Boolean;

    @Column({name: 'payment_status', type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING})
    paymentStatus!: PaymentStatus;

    @Column('uuid', {name: 'gym_id', nullable: true})
    @Index()
    gymId!: string;

    @Column({nullable: true})
    @Length(1, 1000)
    message!: string;

    @Column({nullable: true})
    @Length(1, 50)
    paymentMethod!: string;

    @Column({name: 'x_app_source', nullable: true})
    @Index()
    xAppSource?: string;

    @Column({name: 'x_app_version', nullable: true})
    xAppVersion?: string;

    @Column({name: 'x_app_os', nullable: true})
    xAppOs?: string;

    @Column('uuid', {name: 'created_by_id', nullable: true})
    createdById!: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    lastUpdatedById!: string;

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

    /**
     * DB last update time.
     */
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

    @OneToMany((type) => PosOrderItem, (items: any) => items.posOrder)
    items?: PosOrderItem[];

    @ManyToOne(() => Customer)
    @JoinColumn({ name: 'customer_id' })
    customer: Customer;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'created_by_id', referencedColumnName: 'id' })
    createdBy!: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({ name: 'last_updated_by_id', referencedColumnName: 'id' })
    lastUpdatedBy!: Admin;
}

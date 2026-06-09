import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    Index,
    ManyToOne,
    JoinColumn
} from 'typeorm';
import {Length, IsBoolean} from 'class-validator';
import {OrderPrivateCoachSession} from './OrderPrivateCoachSession';
import {PaymentStatus, PrivateCoachStatus} from "../../schema/root/enum";
import {SessionContract} from "./SessionContract";

@Entity({name: 'order_private_coaches'})
export class OrderPrivateCoach extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ name: 'name' })
    name: string;

    @Column({name: 'short_code'})
    @Length(1, 30)
    shortCode!: string;

    @Column('uuid', {name: 'customer_id'})
    @Index()
    customerId!: string;

    @Column('decimal', {name: 'subtotal', precision: 16, scale: 3})
    subtotal!: number;

    @Column('decimal', {name: 'total', precision: 16, scale: 3})
    total!: number;

    @Column('decimal', {name: 'pending_amount', precision: 16, scale: 3, default: 0.0})
    pendingAmount!: number;

    @Column('uuid', {name: 'session_contract_id', nullable: true})
    sessionContractId?: string;

    @Column('decimal', {name: 'discounted_amount', precision: 16, scale: 3, nullable: true})
    discountedAmount?: number;

    @Column('decimal', {name: 'total_tax', precision: 16, scale: 3, nullable: true})
    totalTax!: number;

    @Column('decimal', {name: 'tax_rate', precision: 16, scale: 3, nullable: true})
    taxRate!: number;

    @Column('decimal', {name: 'refund', nullable: true, precision: 16, scale: 3, default: null})
    refund!: number;

    @Column({name: 'status', type: 'enum', enum: PrivateCoachStatus, default: PrivateCoachStatus.ACTIVE})
    status!: PrivateCoachStatus;

    @Column({name: 'payment_status', type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING})
    paymentStatus!: PaymentStatus;

    @Column('uuid', {name: 'country_id', nullable: true})
    countryId!: string;

    @Column('uuid', {name: 'brand_id', nullable: true})
    @Index()
    brandId!: string;

    @Column({nullable: true})
    @Length(1, 1000)
    message!: string;

    @Column({name: 'just_booking', default: false})
    @IsBoolean()
    justBooking!: boolean;

    @Column({name: 'source', default: 'MOBILE'})
    @Length(1, 30)
    source!: string;

    @Column({name: 'x_app_source', nullable: true})
    @Index()
    xAppSource?: string;

    @Column({name: 'x_app_version', nullable: true})
    xAppVersion?: string;

    @Column({name: 'x_app_os', nullable: true})
    xAppOs?: string;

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

    @Column({name: 'member_ids', type: 'text', array: true, nullable: true})
    memberIds?: string[];

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

    /**
     * Relations
     */

    @ManyToOne(() => SessionContract)
    @JoinColumn({name: 'session_contract_id'})
    sessionContract?: SessionContract;

    @OneToMany((type) => OrderPrivateCoachSession, (sessions: any) => sessions.order)
    sessions?: OrderPrivateCoachSession[];
}

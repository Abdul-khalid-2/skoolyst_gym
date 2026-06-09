import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    BaseEntity, CreateDateColumn, UpdateDateColumn,
} from 'typeorm';
import {Currency} from './root/currency';
import {OrderPaymentStatus} from "../../schema/root/enum";

@Entity({name: 'contract_payment'})
export class OrderPayment extends BaseEntity {

    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({
        name: 'status',
        type: 'enum',
        enum: OrderPaymentStatus,
        default: OrderPaymentStatus.PENDING,
    })
    status!: OrderPaymentStatus;

    @Column('decimal', {precision: 16, scale: 3})
    amount!: number;

    @Column('decimal', {name: 'discounted_amount', precision: 16, scale: 3, nullable: true})
    discountedAmount?: number;

    @Column('uuid', {name: 'session_contract_id', nullable: true})
    sessionContractId!: string;

    @Column('uuid', {name: 'order_id', nullable: true})
    orderId?: string;

    // Payment ID from Order Service
    @Column('uuid', {name: 'payment_id', nullable: true})
    paymentId?: string;

    @Column({nullable: true})
    paymentMethodId!: string;

    @Column((type) => Currency)
    currency!: Currency;

    @Column({nullable: true})
    date!: Date;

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

    //TODO add foreign key to order
    // @ManyToOne(() => Order, order => order.payments)
    // @JoinColumn({ name: 'order_id' })
    // order!: Order;

    //TODO add foreign key to contract
    // @ManyToOne(() => Contract, contract => contract.payments)
    // @JoinColumn({ name: 'session_contract_id' })
    // contract!: Contract;
}

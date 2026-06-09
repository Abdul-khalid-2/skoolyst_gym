import {Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, BaseEntity, UpdateDateColumn, ManyToOne, JoinColumn, Index, Check,} from 'typeorm';
import {Instructor} from './Instructor';
import {Payment} from './Payment';
import {CommissionType} from "../../schema/instructor-commission/enum";
import {Customer} from "./Customer";
import {OrderType} from "../../schema/root/enum";
import {Service} from "./Service";

@Entity({name: 'commissions'})
export class Commission extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({name: 'order_type', type: 'enum', enum: OrderType})
    @Index()
    orderType!: OrderType;

    @Column('uuid',{ name: 'gym_id' })
    @Index()
    gymId!: string;

    @Column('uuid',{ name: 'instructor_id' })
    @Index()
    instructorId: string;

    @Column('uuid', { name: 'service_id',  nullable: true })
    @Index()
    serviceId?: string;

    @Column('uuid', { name: 'class_id',  nullable: true })
    @Index()
    classId?: string;

    @Column('uuid',{ name: 'customer_id' })
    @Index()
    customerId!: string;

    @Column({ type: 'enum', name: 'type', enum:CommissionType })
    type!: CommissionType;

    @Column({type: 'float', nullable: true})
    @Check('"percentage" BETWEEN 0 AND 100')
    percentage!: number;

    @Column({name: 'amount', type: 'float'})
    amount!: number;

    @Column({name: 'currency_code'})
    currencyCode: string;

    @Column({name: 'currency_symbol'})
    currencySymbol: string;

    @Column('uuid', {name: 'payment_id'})
    @Index()
    paymentId!: string;

    @Column('uuid', { name: 'session_contract_id',  nullable: true })
    @Index()
    sessionContractId: string;

    @Column({ type: 'boolean', name: 'settlement', default: false })
    settlement?: boolean;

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
    @ManyToOne(() => Instructor)
    @JoinColumn({ name: 'instructor_id' })
    instructor: Instructor;

    @ManyToOne(() => Service)
    @JoinColumn({ name: 'service_id' })
    service: Service;

    @ManyToOne(() => Payment)
    @JoinColumn({ name: 'payment_id' })
    payment: Payment;

    @ManyToOne(() => Customer)
    @JoinColumn({ name: 'customer_id' })
    customer: Customer;
}

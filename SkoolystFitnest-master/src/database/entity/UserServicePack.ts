import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn, BaseEntity } from 'typeorm';
import { Customer } from "./Customer";
import { Membership } from "./Membership";
import { PaymentPlan } from "./PaymentPlan";

@Entity('user_service_packs')
export class UserServicePack extends BaseEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'customer_id', type: 'uuid' })
    customerId: string;

    @Column({ name: 'membership_id', type: 'uuid' })
    membershipId: string;

    @Column({ name: 'payment_plan_id', type: 'uuid' })
    paymentPlanId: string;

    @Column({ name: 'service_id', type: 'uuid', nullable: true })
    serviceId?: string;

    @Column({ name: 'service_qty', type: 'int', nullable: true })
    serviceQty?: number;

    @Column({ name: 'class_qty', type: 'int', nullable: true })
    classQty?: number;

    @Column({ name: 'class_id', type: 'uuid', nullable: true })
    classId?: string;

    /**
     * Relations
     */
    @ManyToOne(() => Customer)
    @JoinColumn({ name: 'customer_id' })
    customer: Customer;

    @ManyToOne(() => Membership, { nullable: true })
    @JoinColumn({ name: 'membership_id' })
    membership?: Membership;

    @ManyToOne(() => PaymentPlan, { nullable: true })
    @JoinColumn({ name: 'payment_plan_id' })
    paymentPlan?: PaymentPlan;
}
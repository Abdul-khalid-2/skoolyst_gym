import {
    Entity,
    Column,
    PrimaryGeneratedColumn,
    ManyToOne,
    JoinColumn,
    BaseEntity
} from 'typeorm';
import { Service } from "./Service";
import { PaymentPlan } from "./PaymentPlan";

@Entity('service_packs')
export class ServicePack extends BaseEntity{
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'payment_plan_id', type: 'uuid', nullable: false })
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
    @ManyToOne(() => PaymentPlan)
    @JoinColumn({ name: 'payment_plan_id', referencedColumnName: 'id' })
    paymentPlan!: PaymentPlan;

    @ManyToOne(() => Service, { nullable: true })
    @JoinColumn({ name: 'service_id' })
    service?: Service;
}
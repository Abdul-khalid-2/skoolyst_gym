import {Entity, PrimaryGeneratedColumn, Column, BaseEntity, ManyToOne, JoinColumn, Index, Check} from 'typeorm';
import {CommissionType} from "../../schema/instructor-commission/enum";
import {Service} from "./Service";
import {OrderType} from "../../schema/root/enum";
import {GymClass} from "./GymClass";

@Entity({name: 'instructor_commissions'})
export class InstructorCommission extends BaseEntity {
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
    serviceId?: string;

    @Column('uuid', { name: 'class_id',  nullable: true })
    classId?: string;

    @Column({ type: 'enum', name: 'type', enum:CommissionType })
    type!: CommissionType;

    @Column({type: 'float', nullable: true})
    @Check('"percentage" BETWEEN 0 AND 100')
    percentage?: number;

    @Column({name: 'amount', type: 'float', nullable: true})
    amount?: number;

    @Column({name: 'currency_code', nullable: true})
    currencyCode?: string;

    @Column({name: 'currency_symbol', nullable: true})
    currencySymbol?: string;

    /**
    * Relations
    * */

    @ManyToOne(() => Service)
    @JoinColumn({ name: 'service_id' })
    @Index()
    service: Service;

    @ManyToOne(() => GymClass)
    @JoinColumn({ name: 'class_id' })
    @Index()
    gymClass: GymClass;
}

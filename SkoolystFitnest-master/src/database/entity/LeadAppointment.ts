import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';

import {AppointmentOutcome, FollowUpStatus} from './root/enums';
import {Lead} from './Lead';
import {Admin} from "./Admin";

@Entity({name: 'lead_appointments'})
export class LeadAppointment extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @JoinColumn({name: 'lead_id'})
    @Column('uuid', {name: 'lead_id'})
    @Index()
    leadId!: string;

    @Column('uuid', {name: 'created_by_id', nullable: false})
    @Index()
    createdById?: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    lastUpdatedById?: string;

    @Column('date', {name: 'appointment_date', nullable: true})
    @Index()
    appointmentDate?: Date;

    @Column('time', {name: 'appointment_time', nullable: true})
    appointmentTime!: Date;

    @Column({name: 'appointment_created_by', nullable: true})
    @Index()
    appointmentCreatedById?: string;

    @Column({name: 'note', nullable: true})
    note?: string;

    @Column({
        name: 'outcome',
        type: 'enum',
        enum: AppointmentOutcome,
        nullable: true,
    })
    outcome!: AppointmentOutcome;

    // outcome fields !

    @Column('date', {name: 'outcome_rescheduled_date', nullable: true})
    @Index()
    outcomeRescheduledDate?: Date;

    @Column('time', {name: 'outcome_rescheduled_time', nullable: true})
    outcomeRescheduledTime!: Date;

    @Column({name: 'outcome_rescheduled_note', nullable: true})
    outcomeRescheduledNote?: string;

    @Column({name: 'outcome_not_interested_note', nullable: true})
    outcomeNotInterestedNote?: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    @Column({
        name: 'db_status',
        type: 'enum',
        enum: FollowUpStatus,
        nullable: false,
        default: FollowUpStatus.ACTIVE,
    })
    dbStatus!: FollowUpStatus;

    @Column({name: 'lead_call_id', nullable: true})
    leadCallId?: string;

    @Column({name: 'external_id', nullable: true})
    externalId?: string;

    @Column({name: 'batch_no', nullable: true})
    batchNo?: string;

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

    @ManyToOne((type: any) => Lead, (lead: { appointments: any }) => lead.appointments, {
        nullable: false,
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
    })
    @JoinColumn({name: 'lead_id'})
    lead!: Lead;

    @Column('uuid', {name: 'gym_id', nullable: true})
    @Index()
    gymId!: string;

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'created_by_id'})
    createdBy: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'last_updated_by_id', referencedColumnName: 'id'})
    lastUpdatedBy!: Admin;
}

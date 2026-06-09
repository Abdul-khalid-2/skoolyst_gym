import {
    BaseEntity,
    Column,
    CreateDateColumn, Entity,
    Index,
    JoinColumn, ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm";
import {LeadTimelineType} from "./root/enums";
import {LeadCall} from "./LeadCall";
import {LeadTask} from "./LeadTask";
import {LeadAppointment} from "./LeadAppointment";
import {LeadNote} from "./LeadNote";
import {LeadEmail} from "./LeadEmail";
import {LeadNotification} from "./LeadNotification";
import {Lead} from "./Lead";
import {Customer} from "./Customer";
import {Admin} from "./Admin";

@Entity({ name: 'lead_timelines' })
export class LeadTimeline extends BaseEntity{
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @JoinColumn({ name: "lead_id" })
    @Column("uuid", { name: "lead_id", nullable: false })
    @Index()
    leadId!: string;

    @Column({
        name: "type",
        type: "enum",
        enum: LeadTimelineType,
        nullable: false,
    })
    type!: LeadTimelineType;

    @JoinColumn({ name: 'gym_id' })
    @Column({ name: 'gym_id', nullable: false })
    gymId!: string;

    @Column({ name: 'call_details', type: 'text', nullable: true })
    callDetails?: LeadCall;

    @Column({ name: 'task_details', type: 'text', nullable: true })
    taskDetails?: LeadTask;

    @Column({ name: 'appointment_details', type: 'text', nullable: true })
    appointmentDetails?: LeadAppointment;

    @Column({ name: 'note_details', type: 'text', nullable: true })
    noteDetails?: LeadNote;

    @Column({ name: 'email_details', type: 'text', nullable: true })
    emailDetails?: LeadEmail;

    @Column({ name: 'notification_details', type: 'text', nullable: true })
    notificationDetails?: LeadNotification;

    @Column({ name: 'lead_details', type: 'text', nullable: true })
    leadDetails?: Lead;

    @Column({ name: 'customer_details', type: 'text', nullable: true })
    customerDetails?: Customer;

    @Column({ name: 'membership_details', type: 'text', nullable: true })
    membershipDetails?: object;

    @Column({ name: "trial_details", type: 'text', nullable: true })
    trialDetails?: object;

    @Column({ name: "service_contract_details", type: 'text', nullable: true })
    serviceContractDetails?: object;

    @Column({ name: "class_booking_details", type: 'text', nullable: true })
    classBookingDetails?: object;

    @Column({ name: "pos_purchase_details", type: 'text', nullable: true })
    posPurchaseDetails?: object;

    @Column('uuid', { name: 'created_by_id', nullable: true })
    @Index()
    createdById?: string;
    
    @Column({ name: 'external_id', nullable: true })
    externalId?: string;

    @Column({ name: 'batch_no', nullable: true })
    batchNo?: string;

    @CreateDateColumn({
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP(6)',
        name: 'created_at',
    })
    createdAt!: Date;

    /**
     * Relations
     */
    @ManyToOne((type: any) => Lead, (lead: { leadTimelines: any }) => lead.leadTimelines, {
        nullable: false,
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
    })
    @JoinColumn({ name: "lead_id" })
    lead!: Lead;

    @ManyToOne(() => Admin)
    @JoinColumn({ name:'created_by_id' })
    createdBy: Admin;

}
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, BaseEntity, UpdateDateColumn, ManyToOne, JoinColumn, Index } from "typeorm";

import { Length } from "class-validator";
import { Lead } from "./Lead";
import { FollowUpStatus, NotificationDiffusionGroup, NotificationDiffusionType } from "./root/enums";

@Entity({ name: "lead_notifications" })
export class LeadNotification extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @JoinColumn({ name: "lead_id" })
    @Column("uuid", { name: "lead_id", nullable: true })
    @Index()
    leadId?: string;

    @Column("uuid", { name: "created_by_id", nullable: false })
    @Index()
    createdById?: string;

    @Column("uuid", { name: "last_updated_by_id", nullable: true })
    lastUpdatedById?: string;

    @Column({ name: "notification_created_by", nullable: false })
    notificationCreatedById!: string;

    @Column({
        name: "db_status",
        type: "enum",
        enum: FollowUpStatus,
        nullable: false,
        default: FollowUpStatus.ACTIVE,
    })
    dbStatus!: FollowUpStatus;

    @Column({ name: "description", nullable: false })
    @Length(1, 500)
    description!: string;

    @Column({ name: "title", nullable: false, default: "Notification" }) // TODO: remove default
    @Length(1, 60)
    title!: string;

    @Column({
        name: "diffusion_type",
        type: "enum",
        enum: NotificationDiffusionGroup,
        nullable: false,
        default: NotificationDiffusionGroup.FOLLOWUP,
    })
    diffusionGroup!: NotificationDiffusionGroup;

    // ID of origin group diffusion
    @Column({name: "diffusion_group_id", nullable: true })
    diffusionGroupId?: string;

    @Column({
        name: "diffusion_group",
        type: "enum",
        enum: NotificationDiffusionType,
        nullable: true,
    })
    diffusionType?: NotificationDiffusionType;

    @Column("uuid", { name: "customer_id", nullable: true })
    customerId?: string;

    @Column({ default: false })
    viewed!: Boolean;

    @Column({ name: 'external_id', nullable: true })
    externalId?: string;

    @Column({ name: 'batch_no', nullable: true })
    batchNo?: string;

    @CreateDateColumn({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP(6)",
        name: "created_at",
    })
    createdAt!: Date;

    /**
     * DB last update time.
     */
    @UpdateDateColumn({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP(6)",
        onUpdate: "CURRENT_TIMESTAMP(6)",
        name: "updated_at",
    })
    updatedAt!: Date;

    /**
     * Relations
     */

    @ManyToOne((type: any) => Lead, (lead: { notifications: any }) => lead.notifications, {
        nullable: false,
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
    })
    @JoinColumn({ name: "lead_id" })
    lead!: Lead;

    @Column("uuid", { name: "gym_id", nullable: true })
    @Index()
    gymId?: string;
}

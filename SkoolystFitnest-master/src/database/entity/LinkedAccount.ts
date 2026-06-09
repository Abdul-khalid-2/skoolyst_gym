import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, BaseEntity, UpdateDateColumn, ManyToOne, JoinColumn, Index, OneToOne } from "typeorm";

import { Length, IsEmail } from "class-validator";
import { Lead } from "./Lead";
import { GenderType } from "./root/enums";
import { Customer } from "./Customer";

@Entity({ name: "linked_accounts" })
export class LinkedAccount extends BaseEntity {

    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @JoinColumn({ name: "lead_id" })
    @Column("uuid", { name: "lead_id", nullable: false })
    @Index()
    leadId!: string;

    @Column({ name: "first_name", nullable: false })
    @Length(1, 100)
    firstName!: string;

    @Column({ name: "last_name", nullable: false })
    @Length(1, 100)
    lastName!: string;

    @Column({
        name: "gender",
        type: "enum",
        enum: GenderType,
        nullable: true,
    })
    gender!: GenderType;

    @Column("date", { name: "dob", nullable: true, default: null })
    dob!: Date;

    @Column({ name: "has_unique_email", default: false })
    hasUniqueEmail!: boolean;

    @Column({ name: "email", nullable: true })
    @Index()
    @IsEmail()
    email?: string;

    @Column({ name: "phone_number", nullable: false })
    phoneNumber!: string;

    @Column({ name: "photo", nullable: true })
    photo?: string;

    /**
     * DB last create / update time & user .
     */
    @UpdateDateColumn({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP(6)",
        onUpdate: "CURRENT_TIMESTAMP(6)",
        name: "updated_at",
    })
    updatedAt!: Date;

    @Column("uuid", { name: "created_by_id", nullable: false })
    @Index()
    createdById?: string;

    @Column("uuid", { name: "last_updated_by", nullable: true })
    @Index()
    lastUpdatedById?: string;

    @CreateDateColumn({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP(6)",
        name: "created_at",
    })
    createdAt!: Date;

    /**
     * Relations
     */

    @ManyToOne((type: any) => Lead, (lead: { linkedAccounts: any }) => lead.linkedAccounts, {
        nullable: true,
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        orphanedRowAction: "delete", // remove orphan accounts !
    })
    @JoinColumn({ name: "lead_id" })
    lead!: Lead;

    // relation to the Customer created by this linked Account
    @JoinColumn({ name: "customer_id" })
    @Column("uuid", { name: "customer_id", nullable: true })
    customerId!: string;

    @OneToOne((type: any) => Customer, (customer: any) => customer.linkedAccount, {
        nullable: true,
        onDelete: "SET NULL",
        onUpdate: "SET NULL",
    })
    @JoinColumn({ name: "customer_id" })
    customer!: Customer;
}

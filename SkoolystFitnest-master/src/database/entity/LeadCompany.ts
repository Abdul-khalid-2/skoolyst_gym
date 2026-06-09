import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
    Index,
    ManyToOne, JoinColumn
} from "typeorm";

import { Length } from "class-validator";
import { Lead } from "./Lead";
import { CompanyIndustry } from "./root/enums";
import {Admin} from "./Admin";

@Entity({ name: "lead_companies" })
export class LeadCompany extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column("uuid", { name: "created_by_id", nullable: false })
    @Index()
    createdById?: string;

    @Column("uuid", { name: "last_updated_by_id", nullable: true })
    @Index()
    lastUpdatedById?: string;

    @Column()
    @Index()
    @Length(1, 150)
    name!: string;

    @Column({ name: "status", nullable: true, default: "ACTIVE" })
    status?: string;

    @Column({ name: "industry", nullable: false })
    industry?: CompanyIndustry;

    @Column({ name: "address", nullable: true })
    address?: string;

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

    @OneToMany((type) => Lead, (leads) => leads.company)
    leads?: Lead[];

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'created_by_id'})
    createdBy: Admin;

    @ManyToOne(() => Admin)
    @JoinColumn({name: 'last_updated_by_id', referencedColumnName: 'id'})
    lastUpdatedBy!: Admin;
}

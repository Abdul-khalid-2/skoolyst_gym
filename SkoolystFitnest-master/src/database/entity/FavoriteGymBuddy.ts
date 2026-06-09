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
} from "typeorm";
import { Customer } from "./Customer";

@Entity({ name: "favorite_gym_buddies" })
export class FavoriteGymBuddy extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @JoinColumn({ name: "favoriter_id" })
    @Column("uuid", { name: "favoriter_id" })
    @Index()
    favoriterId!: string;

    @JoinColumn({ name: "favoritee_id" })
    @Column("uuid", { name: "favoritee_id" })
    @Index()
    favoriteeId!: string;

    @Column({ name: "active_status", default: true })
    @Index()
    activeStatus!: boolean;

    /**
     * timestamps.
     */

    @CreateDateColumn({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP(6)",
        name: "created_at",
    })
    createdAt!: Date;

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

    @ManyToOne((type: any) => Customer, (gymBuddy: { favorteGymBuddies: any }) => gymBuddy.favorteGymBuddies, {
        nullable: false,
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
    })
    @JoinColumn({ name: "favoriter_id" })
    favoriter!: Customer;
}

import { Entity, BaseEntity, Index, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import {Gym} from "./Gym";

@Entity({ name: 'gym_admins' })
export class GymAdmin extends BaseEntity {

    @PrimaryColumn({ name: 'gym_id' ,type: "uuid" })
    @Index()
    gymId!: string;

    @PrimaryColumn({ name: 'admin_id' ,type: "uuid" })
    @Index()
    adminId!: string;

    @ManyToOne(() => Gym)
    @JoinColumn({ name: 'gym_id' })
    gym!: Gym;

}
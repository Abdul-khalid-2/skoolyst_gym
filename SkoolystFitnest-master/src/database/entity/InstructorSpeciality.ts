import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    OneToMany,
} from 'typeorm';

import {Length} from 'class-validator';

import {AssignedInstructorSpeciality} from './AssignedInstructorSpeciality';

export enum StatusTypes {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    DELETED = 'DELETED',
}

@Entity({name: 'instructor_specialities'})
export class InstructorSpeciality extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column()
    @Length(1, 150)
    name!: string;

    @Column({nullable: true})
    @Length(1, 255)
    icon!: string;

    @Column({
        type: 'enum',
        enum: StatusTypes,
    })
    status!: StatusTypes;

    @CreateDateColumn({
        name: 'created_at',
        type: 'timestamptz',
        default: (): string => 'CURRENT_TIMESTAMP(6)',
    })
    createdAt!: Date;
    /**
     * DB last update time.
     */
    @UpdateDateColumn({
        name: 'updated_at',
        type: 'timestamptz',
        default: (): string => 'CURRENT_TIMESTAMP(6)',
        onUpdate: 'CURRENT_TIMESTAMP(6)',
    })
    updatedAt!: Date;

    @Column('uuid', {name: 'created_by_id'})
    createdBy!: string;

    @Column('uuid', {name: 'last_updated_by_id', nullable: true})
    lastUpdatedBy: string;

    /**
     * Relations
     */

    @OneToMany(
        (type) => AssignedInstructorSpeciality,
        (assignedInstructorSpecialities) => assignedInstructorSpecialities.instructorSpeciality
    )
    assignedInstructorSpecialities!: AssignedInstructorSpeciality[];
}

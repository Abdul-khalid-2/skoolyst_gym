import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    BaseEntity,
    UpdateDateColumn,
    Index,
    ManyToOne,
    JoinColumn,
} from 'typeorm';

import {Instructor} from './Instructor';
import {InstructorSpeciality} from './InstructorSpeciality';

@Entity({name: 'assigned_instructor_specialities'})
export class AssignedInstructorSpeciality extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column('uuid', {name: 'instructor_id'})
    @Index()
    instructorId!: string;

    @Column('uuid', {name: 'instructor_speciality_id'})
    @Index()
    instructorSpecialityId!: string;

    /**
     * Relations
     */

    @ManyToOne(
        (type: any) => Instructor,
        (instructor: { assignedInstructorSpecialities: any }) => instructor.assignedInstructorSpecialities,
        {
            nullable: false,
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
        }
    )
    @JoinColumn({name: 'instructor_id', referencedColumnName: 'id'})
    instructor!: Instructor;

    @ManyToOne(
        (type: any) => InstructorSpeciality,
        (instructorSpeciality: { assignedInstructorSpecialities: any }) =>
            instructorSpeciality.assignedInstructorSpecialities,
        {
            nullable: false,
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
        }
    )
    @JoinColumn({name: 'instructor_speciality_id', referencedColumnName: 'id'})
    instructorSpeciality!: InstructorSpeciality;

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
}

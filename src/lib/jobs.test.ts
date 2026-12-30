import { describe, it, expect } from 'vitest';
import {
    filterByDepartment,
    filterByLocation,
    filterRoles,
    formatPostedDate,
    getDepartments,
    getLocations,
    sortByNewest,
} from './jobs';
import type { Job } from '../types/job';

/**
 * Create a small job fixture with optional field overrides.
 *
 * @param slug - Stable job slug.
 * @param postedDate - ISO date when the job was posted.
 * @param overrides - Fields to override on the default fixture.
 * @returns A complete job fixture.
 */
function makeJob(
    slug: string,
    postedDate: string,
    overrides: Partial<Job> = {},
): Job {
    return {
        slug,
        title: `Role ${slug}`,
        department: 'Technology',
        location: 'Remote',
        type: 'Full-time',
        remote: true,
        postedDate,
        summary: 'A role.',
        ...overrides,
    };
}

describe('department and location options', () => {
    const jobs = [
        makeJob('a', '2027-01-01', { department: 'Technology' }),
        makeJob('b', '2027-01-02', { department: 'Finance' }),
        makeJob('c', '2027-01-03', { department: 'Technology' }),
    ];

    it('returns sorted unique departments', () => {
        expect(getDepartments(jobs)).toEqual(['Finance', 'Technology']);
    });

    it('returns sorted unique locations', () => {
        const jobsWithLocations = [
            makeJob('a', '2027-01-01', { location: 'Remote' }),
            makeJob('b', '2027-01-02', { location: 'London' }),
            makeJob('c', '2027-01-03', { location: 'Remote' }),
        ];
        expect(getLocations(jobsWithLocations)).toEqual(['London', 'Remote']);
    });
});

describe('filterByDepartment', () => {
    const jobs = [
        makeJob('a', '2027-01-01', { department: 'Technology' }),
        makeJob('b', '2027-01-02', { department: 'Finance' }),
    ];

    it('filters by department', () => {
        expect(filterByDepartment(jobs, 'Finance').map((job) => job.slug)).toEqual(['b']);
    });

    it('returns all jobs for an empty department', () => {
        expect(filterByDepartment(jobs, '').map((job) => job.slug)).toEqual(['a', 'b']);
    });

    it('returns no jobs for an unknown department', () => {
        expect(filterByDepartment(jobs, 'Unknown')).toEqual([]);
    });
});

describe('filterByLocation', () => {
    const jobs = [
        makeJob('a', '2027-01-01', { location: 'Remote' }),
        makeJob('b', '2027-01-02', { location: 'London' }),
    ];

    it('filters by location', () => {
        expect(filterByLocation(jobs, 'London').map((job) => job.slug)).toEqual(['b']);
    });

    it('returns all jobs for an empty location', () => {
        expect(filterByLocation(jobs, '').map((job) => job.slug)).toEqual(['a', 'b']);
    });

    it('returns no jobs for an unknown location', () => {
        expect(filterByLocation(jobs, 'Unknown')).toEqual([]);
    });
});

describe('filterRoles', () => {
    const jobs = [
        makeJob('a', '2027-01-01', {
            department: 'Technology',
            location: 'Remote',
        }),
        makeJob('b', '2027-03-15', {
            department: 'Finance',
            location: 'London',
        }),
        makeJob('c', '2027-02-10', {
            department: 'Technology',
            location: 'London',
        }),
    ];

    it('supports department-only filtering', () => {
        expect(filterRoles(jobs, 'Technology', '').map((job) => job.slug)).toEqual([
            'c',
            'a',
        ]);
    });

    it('supports location-only filtering', () => {
        expect(filterRoles(jobs, '', 'London').map((job) => job.slug)).toEqual([
            'b',
            'c',
        ]);
    });

    it('combines department and location with OR semantics', () => {
        expect(
            filterRoles(jobs, 'Technology', 'London').map((job) => job.slug),
        ).toEqual(['b', 'c', 'a']);
    });

    it('restores the full sorted list when both filters are empty', () => {
        expect(filterRoles(jobs, '', '').map((job) => job.slug)).toEqual([
            'b',
            'c',
            'a',
        ]);
    });

    it('returns no jobs for unknown combined values', () => {
        expect(filterRoles(jobs, 'Unknown department', 'Unknown location')).toEqual([]);
    });
});

describe('sortByNewest', () => {
    it('orders jobs by posted date, newest first', () => {
        const jobs = [
            makeJob('a', '2027-01-01'),
            makeJob('b', '2027-03-15'),
            makeJob('c', '2027-02-10'),
        ];
        expect(sortByNewest(jobs).map((j) => j.slug)).toEqual(['b', 'c', 'a']);
    });

    it('does not mutate the input array', () => {
        const jobs = [makeJob('a', '2027-01-01'), makeJob('b', '2027-03-15')];
        const original = jobs.map((j) => j.slug);
        sortByNewest(jobs);
        expect(jobs.map((j) => j.slug)).toEqual(original);
    });
});

describe('formatPostedDate', () => {
    it('formats an ISO date as a readable string', () => {
        expect(formatPostedDate('2027-01-05')).toBe('January 5, 2027');
    });

    it('returns the raw value when the date is unparseable', () => {
        expect(formatPostedDate('not-a-date')).toBe('not-a-date');
    });
});

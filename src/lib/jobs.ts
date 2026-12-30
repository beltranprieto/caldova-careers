/**
 * Pure, side-effect-free helpers for working with job postings.
 *
 * These operate on plain `Job[]` arrays (already loaded from the content
 * collection by the calling page) so they can be unit tested without the Astro
 * content runtime or a database.
 */
import type { Job } from '../types/job';

/** Return sorted, unique department values (does not mutate input). */
export function getDepartments(jobs: Job[]): string[] {
    return [...new Set(jobs.map((job) => job.department))].sort((a, b) =>
        a.localeCompare(b),
    );
}

/** Return sorted, unique location values (does not mutate input). */
export function getLocations(jobs: Job[]): string[] {
    return [...new Set(jobs.map((job) => job.location))].sort((a, b) =>
        a.localeCompare(b),
    );
}

/** Return jobs in one department. */
export function filterByDepartment(jobs: Job[], department: string): Job[] {
    if (!department) {
        return [...jobs];
    }
    return jobs.filter((job) => job.department === department);
}

/** Return jobs in one location. */
export function filterByLocation(jobs: Job[], location: string): Job[] {
    if (!location) {
        return [...jobs];
    }
    return jobs.filter((job) => job.location === location);
}

/**
 * Return jobs matching the department or location filter.
 * Empty filter values are ignored.
 */
export function filterRoles(
    jobs: Job[],
    department: string,
    location: string,
): Job[] {
    if (!department && !location) {
        return sortByNewest(jobs);
    }

    const matchingJobs = jobs.filter((job) => {
        const matchesDepartment = department
            ? job.department === department
            : false;
        const matchesLocation = location ? job.location === location : false;
        return matchesDepartment || matchesLocation;
    });

    return sortByNewest(matchingJobs);
}

/** Return jobs sorted by posted date, newest first (does not mutate input). */
export function sortByNewest(jobs: Job[]): Job[] {
    return [...jobs].sort(
        (a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime(),
    );
}

/**
 * Format an ISO-8601 date as a human-readable posted date,
 * e.g. "January 5, 2027". Falls back to the raw value if unparseable.
 */
export function formatPostedDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
    });
}

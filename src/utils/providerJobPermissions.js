export const getProviderJobPermissions = (booking) => {
    const assignmentType = booking?.assigned_to?.assignment_type;
    const normalizedAssignmentType = typeof assignmentType === 'string' ? assignmentType.trim().toLowerCase() : null;
    const isTeamJob = normalizedAssignmentType === 'team';
    const isIndividualJob = normalizedAssignmentType === 'individual';
    const isLeader = booking?.assigned_to?.is_leader === true;
    const backendCanManageJob = booking?.assigned_to?.can_manage_job;
    const canManageJob = typeof backendCanManageJob === 'boolean' ? backendCanManageJob : (isIndividualJob || (isTeamJob && isLeader));

    return {
        assignmentType,
        isTeamJob,
        isIndividualJob,
        isLeader,
        canManageJob,
    };
};
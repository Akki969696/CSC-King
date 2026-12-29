import React from 'react';
import {
  getResumeLabels,
  type JobResumeData,
  type ResumeTemplate,
} from '../../data/resumeTemplates';

interface JobResumePreviewProps {
  data: JobResumeData;
  template: ResumeTemplate;
}

export const JobResumePreview: React.FC<JobResumePreviewProps> = ({
  data,
  template,
}) => {
  const labels = getResumeLabels(data.docLang);
  const textScale =
    data.fontSize === 'compact'
      ? 'text-[10.5px] leading-[1.42]'
      : data.fontSize === 'large'
      ? 'text-[12.5px] leading-[1.52]'
      : 'text-[11.5px] leading-[1.48]';

  const contactItems = [
    data.phone.trim(),
    data.email.trim(),
    data.location.trim(),
    data.linkedin.trim(),
  ].filter(Boolean);

  const validExperience = data.showExperience
    ? data.experience.filter((e) => e.role.trim() || e.company.trim() || e.highlights.trim())
    : [];
  const validEducation = data.showEducation
    ? data.education.filter((e) => e.degree.trim() || e.institute.trim())
    : [];
  const validProjects = data.showProjects
    ? data.projects.filter((p) => p.title.trim() || p.description.trim())
    : [];
  const validSkills = data.showSkills ? data.skills.filter((s) => s.trim()) : [];

  const personalRows = data.showPersonal
    ? [
        { label: labels.dob, value: data.dob.trim() },
        { label: labels.maritalStatus, value: data.maritalStatus.trim() },
        { label: labels.nationality, value: data.nationality.trim() },
        { label: labels.hobbies, value: data.hobbies.trim() },
      ].filter((r) => r.value)
    : [];

  const renderPhoto = (sizeClass = 'w-16 h-16 sm:w-20 sm:h-20') => {
    if (!data.showPhoto || !data.photoDataUrl) return null;
    return (
      <div
        className={`${sizeClass} shrink-0 overflow-hidden bg-slate-100 ${
          data.photoShape === 'circle' ? 'rounded-full' : 'rounded-lg'
        }`}
        style={{ border: `2px solid ${template.accent}` }}
      >
        <img
          src={data.photoDataUrl}
          alt={data.fullName || 'Candidate'}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  };

  const renderSectionTitle = (title: string) => {
    if (template.layout === 'govt-box') {
      return (
        <div
          className="px-2.5 py-1 font-extrabold uppercase tracking-wide text-[11px] mb-2"
          style={{
            backgroundColor: template.tintBg,
            color: template.primary,
            borderBottom: `1.5px solid ${template.primary}`,
          }}
        >
          {title}
        </div>
      );
    }
    if (template.layout === 'minimal') {
      return (
        <h3
          className="font-extrabold uppercase tracking-widest text-[10.5px] mb-1.5"
          style={{ color: template.accent }}
        >
          {title}
        </h3>
      );
    }
    return (
      <div className="mb-2">
        <h3
          className="font-extrabold uppercase tracking-wider text-[11px] pb-0.5"
          style={{
            color: template.primary,
            borderBottom: `1.5px solid ${template.accent}`,
          }}
        >
          {title}
        </h3>
      </div>
    );
  };

  const renderExperienceList = () =>
    validExperience.length > 0 ? (
      <div>
        {renderSectionTitle(labels.experience)}
        <div className="space-y-2.5">
          {validExperience.map((exp) => (
            <div key={exp.id} className="space-y-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-extrabold text-slate-900">
                  {exp.role || 'Role'}
                  {exp.company ? (
                    <span className="font-semibold text-slate-600"> · {exp.company}</span>
                  ) : null}
                </p>
                {exp.duration && (
                  <span
                    className="text-[10px] font-bold whitespace-nowrap"
                    style={{ color: template.accent }}
                  >
                    {exp.duration}
                  </span>
                )}
              </div>
              {exp.location && (
                <p className="text-[10px] text-slate-500">{exp.location}</p>
              )}
              {exp.highlights && (
                <p className="text-slate-700 whitespace-pre-line">{exp.highlights}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    ) : null;

  const renderEducationBlock = () =>
    validEducation.length > 0 ? (
      <div>
        {renderSectionTitle(labels.education)}
        {template.layout === 'govt-box' ? (
          <table className="w-full border-collapse text-left text-[10.5px]">
            <thead>
              <tr style={{ backgroundColor: template.tintBg, color: template.primary }}>
                <th className="border border-slate-300 px-2 py-1 font-bold">{labels.degreeCol}</th>
                <th className="border border-slate-300 px-2 py-1 font-bold">
                  {labels.instituteCol}
                </th>
                <th className="border border-slate-300 px-2 py-1 font-bold text-center">
                  {labels.yearCol}
                </th>
                <th className="border border-slate-300 px-2 py-1 font-bold text-center">
                  {labels.scoreCol}
                </th>
              </tr>
            </thead>
            <tbody>
              {validEducation.map((edu) => (
                <tr key={edu.id}>
                  <td className="border border-slate-300 px-2 py-1 font-bold text-slate-900">
                    {edu.degree}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-slate-700">
                    {edu.institute}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-center text-slate-700">
                    {edu.year}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-center font-semibold text-slate-900">
                    {edu.score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="space-y-1.5">
            {validEducation.map((edu) => (
              <div
                key={edu.id}
                className="flex flex-wrap items-baseline justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-slate-900">{edu.degree}</p>
                  {edu.institute && (
                    <p className="text-[10.5px] text-slate-600">{edu.institute}</p>
                  )}
                </div>
                <div className="text-right text-[10.5px] whitespace-nowrap">
                  {edu.year && (
                    <span className="font-bold" style={{ color: template.accent }}>
                      {edu.year}
                    </span>
                  )}
                  {edu.score && (
                    <span className="text-slate-700 font-semibold">
                      {edu.year ? ' · ' : ''}
                      {edu.score}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    ) : null;

  const renderProjectsBlock = () =>
    validProjects.length > 0 ? (
      <div>
        {renderSectionTitle(labels.projects)}
        <div className="space-y-2">
          {validProjects.map((proj) => (
            <div key={proj.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-bold text-slate-900">{proj.title}</p>
                {proj.subtitle && (
                  <span className="text-[10px] font-semibold text-slate-500">
                    {proj.subtitle}
                  </span>
                )}
              </div>
              {proj.description && (
                <p className="text-slate-700 mt-0.5">{proj.description}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    ) : null;

  const renderSkillsBlock = (compact = false) =>
    validSkills.length > 0 ? (
      <div>
        {renderSectionTitle(labels.skills)}
        {compact ? (
          <ul className="space-y-1 text-slate-800">
            {validSkills.map((sk) => (
              <li key={sk} className="flex items-start gap-1.5">
                <span
                  className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: template.accent }}
                />
                <span>{sk}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {validSkills.map((sk) => (
              <span
                key={sk}
                className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold"
                style={{
                  backgroundColor: template.tintBg,
                  color: template.primary,
                }}
              >
                {sk}
              </span>
            ))}
          </div>
        )}
      </div>
    ) : null;

  const renderPersonalBlock = () =>
    personalRows.length > 0 ? (
      <div>
        {renderSectionTitle(labels.personal)}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
          {personalRows.map((row) => (
            <div key={row.label} className="flex gap-1.5">
              <span className="font-bold text-slate-800 whitespace-nowrap">{row.label}:</span>
              <span className="text-slate-700">{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    ) : null;

  const renderDeclaration = () =>
    data.showDeclaration && data.declarationText.trim() ? (
      <div className="pt-2 border-t border-slate-200 space-y-2">
        <p className="text-[10.5px] font-extrabold uppercase tracking-wider" style={{ color: template.primary }}>
          {labels.declaration}
        </p>
        <p className="text-[10.5px] text-slate-700">{data.declarationText}</p>
        <div className="flex items-end justify-between pt-2 text-[10.5px] text-slate-700">
          <div>
            {data.place && (
              <p>
                <span className="font-bold">{labels.place}:</span> {data.place}
              </p>
            )}
            {data.date && (
              <p>
                <span className="font-bold">{labels.date}:</span> {data.date}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className="font-extrabold text-slate-900">
              {data.fullName || labels.signature}
            </p>
            <p className="text-[9.5px] text-slate-500">({labels.signature})</p>
          </div>
        </div>
      </div>
    ) : null;

  // LAYOUT: Modern Two-Column Split Sidebar
  if (template.layout === 'sidebar-left') {
    return (
      <div
        className={`relative w-full aspect-[210/297] bg-white rounded-xl overflow-hidden shadow-lg border border-slate-200 grid grid-cols-12 ${textScale}`}
        style={{ fontFamily: "'Noto Sans Devanagari', 'DM Sans', sans-serif" }}
      >
        {/* Left Sidebar */}
        <aside
          className="col-span-4 p-4 sm:p-5 flex flex-col gap-4 border-r border-slate-200/80"
          style={{ backgroundColor: template.sidebarBg }}
        >
          <div className="space-y-2.5">
            {renderPhoto('w-20 h-20')}
            <div>
              <h1
                className="text-base sm:text-lg font-extrabold leading-tight"
                style={{ color: template.primary }}
              >
                {data.fullName || 'Your Name'}
              </h1>
              {data.jobTitle && (
                <p
                  className="text-[11px] font-bold mt-1 leading-snug"
                  style={{ color: template.accent }}
                >
                  {data.jobTitle}
                </p>
              )}
            </div>
          </div>

          {contactItems.length > 0 && (
            <div className="space-y-1 text-[10.5px] text-slate-700 break-words">
              {renderSectionTitle(data.docLang === 'mr' ? 'संपर्क' : 'Contact')}
              {contactItems.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          )}

          {renderSkillsBlock(true)}

          {data.showLanguages && data.languagesKnown.trim() && (
            <div>
              {renderSectionTitle(labels.languages)}
              <p className="text-slate-700">{data.languagesKnown}</p>
            </div>
          )}

          {personalRows.length > 0 && (
            <div>
              {renderSectionTitle(labels.personal)}
              <div className="space-y-1 text-[10.5px]">
                {personalRows.map((row) => (
                  <p key={row.label}>
                    <span className="font-bold text-slate-800">{row.label}: </span>
                    <span className="text-slate-700">{row.value}</span>
                  </p>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Right Main Column */}
        <div className="col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden">
          <div className="space-y-3.5">
            {data.showObjective && data.careerObjective.trim() && (
              <div>
                {renderSectionTitle(labels.objective)}
                <p className="text-slate-700">{data.careerObjective}</p>
              </div>
            )}
            {renderExperienceList()}
            {renderEducationBlock()}
            {renderProjectsBlock()}
          </div>
          {renderDeclaration()}
        </div>
      </div>
    );
  }

  // LAYOUT: Executive Dark Header Band + Classic + Minimal + Formal Govt
  const isHeaderBand = template.layout === 'header-band';
  const isGovtBox = template.layout === 'govt-box';

  return (
    <div
      className={`relative w-full aspect-[210/297] bg-white rounded-xl overflow-hidden shadow-lg border border-slate-200 flex flex-col ${textScale}`}
      style={{ fontFamily: "'Noto Sans Devanagari', 'DM Sans', sans-serif" }}
    >
      {/* Outer Frame for Govt Formal */}
      <div
        className={`flex-1 flex flex-col justify-between ${
          isGovtBox ? 'm-3 sm:m-4 border-2 border-slate-700' : ''
        }`}
      >
        <div>
          {/* Header Section */}
          <div
            className={`${
              isHeaderBand
                ? 'px-6 sm:px-8 py-5 text-white'
                : 'px-6 sm:px-8 pt-6 pb-4 border-b border-slate-200'
            }`}
            style={
              isHeaderBand
                ? { backgroundColor: template.primary }
                : isGovtBox
                ? { borderBottom: `2px solid ${template.primary}` }
                : undefined
            }
          >
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                {isGovtBox && (
                  <p
                    className="text-[10px] font-extrabold uppercase tracking-widest"
                    style={{ color: template.accent }}
                  >
                    {data.docLang === 'mr' ? 'नोकरीसाठी रेझ्युमे / बायोडाटा' : 'CURRICULUM VITAE'}
                  </p>
                )}
                <h1
                  className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight"
                  style={{ color: isHeaderBand ? '#FFFFFF' : template.primary }}
                >
                  {data.fullName || 'Your Full Name'}
                </h1>
                {data.jobTitle && (
                  <p
                    className="text-xs sm:text-sm font-bold"
                    style={{ color: isHeaderBand ? '#BAE6FD' : template.accent }}
                  >
                    {data.jobTitle}
                  </p>
                )}
                {contactItems.length > 0 && (
                  <p
                    className={`text-[10.5px] pt-0.5 ${
                      isHeaderBand ? 'text-slate-200' : 'text-slate-600'
                    }`}
                  >
                    {contactItems.join('  ·  ')}
                  </p>
                )}
              </div>
              {renderPhoto('w-16 h-16 sm:w-20 sm:h-20')}
            </div>
          </div>

          {/* Body Content */}
          <div className="px-6 sm:px-8 py-4 space-y-3.5">
            {data.showObjective && data.careerObjective.trim() && (
              <div>
                {renderSectionTitle(labels.objective)}
                <p className="text-slate-700">{data.careerObjective}</p>
              </div>
            )}

            {renderExperienceList()}
            {renderEducationBlock()}
            {renderSkillsBlock(false)}
            {renderProjectsBlock()}

            {data.showLanguages && data.languagesKnown.trim() && (
              <div>
                {renderSectionTitle(labels.languages)}
                <p className="text-slate-700">{data.languagesKnown}</p>
              </div>
            )}

            {renderPersonalBlock()}
          </div>
        </div>

        <div className="px-6 sm:px-8 pb-5">{renderDeclaration()}</div>
      </div>
    </div>
  );
};

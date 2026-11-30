import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';

// Apartados de la administración. La primera es la que se abre por defecto
export const ADMIN_SECTIONS = [
  { id: 'summary', Icon: InsightsOutlinedIcon },
  { id: 'users', Icon: PeopleOutlineIcon },
  { id: 'feedback', Icon: ForumOutlinedIcon },
];

// El apartado va en la dirección (?section=users), así se mantiene al recargar
export const adminSectionFrom = (query) =>
  ADMIN_SECTIONS.find((section) => section.id === query?.section)?.id || ADMIN_SECTIONS[0].id;

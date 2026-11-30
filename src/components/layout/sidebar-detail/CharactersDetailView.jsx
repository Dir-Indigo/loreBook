import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Paper,
  Divider,
  TextField,
  MenuItem,
  Chip,
  List,
  Tooltip,
  Button,
  useMediaQuery,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import SelectAllIcon from '@mui/icons-material/SelectAll';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import CustomButton from '../../common/CustomButton';
import Illustration from '../../common/Illustration';
import IconAction from '../../common/IconAction';
import SelectionActionBar from '../../common/SelectionActionBar';
import { RELATIONSHIP_TYPES } from '../../../constants/constants';
import CharacterCard from '../../characters/CharacterCard';
import CopyGlobalConfirmModal from '../../characters/CopyGlobalConfirmModal';
import CharacterArchetypeManagerModal from '../../characters/CharacterArchetypeManagerModal';
import CharacterTagManagerModal from '../../characters/CharacterTagManagerModal';
import { useCharacterCatalog } from '../../../hooks/useCharacterCatalog';
import { useWorkspaceView, WORKSPACE_VIEW_KEYS } from '../../../context/WorkspaceViewContext';
import { useConfirm } from '../../../context/FeedbackContext';
import { useSidebarDetail } from '../../../context/SidebarDetailContext';
import { corkBoardSx, boardLabelSx } from '../../../constants/corkStyles';
import { useTranslations } from 'next-intl';
import { useListLabel } from '../../../i18n/lists';


// Dentro del panel las cartas son filas: esquinas más sobrias y sin salto al pasar el cursor
const panelCardsSx = {
  '& [id^="character-card-"]': { borderRadius: '10px' },
  '& [id^="character-card-"]:hover': { transform: 'none' },
  // Resalte breve de la carta elegida en el árbol lateral
  '& [id^="character-card-"].flash-highlight': {
    outline: '3px solid',
    outlineColor: (theme) => theme.palette.primary.main,
    outlineOffset: '2px',
  },
};

export default function CharactersDetailView({
  storyId,
  characters = [],
  relationships = [],
  focusedCharacterId = null,
  isExpanded = false,
  onOpenCreateCharacter,
  onOpenEditCharacter,
  onOpenCloneCharacter,
  onDeleteCharacter,
  onSetCharactersGlobal,
  onCopyCharactersAsLocal,
  onRoleChange,
  onCreateRelationship,
  onDeleteRelationship,
}) {
  const confirm = useConfirm();
  const tPanel = useTranslations('charactersPanel');
  const tDelete = useTranslations('deletion');
  const tCommon = useTranslations('common');
  const listText = useListLabel();
  const { setActiveView } = useWorkspaceView();
  const [tabIndex, setTabIndex] = useState(0);
  const containerRef = useRef(null);
  const { activeCatalog, selectCatalog, characterPanelKey } = useSidebarDetail();
  // Con una ficha apartada solo se ofrecen los catálogos: al terminar se vuelve a ella
  const sheetAside = Boolean(characterPanelKey && activeCatalog);
  const backToSheet = sheetAside ? () => selectCatalog(null) : undefined;
  const catalog = useCharacterCatalog();
  // Los contadores solo se muestran con el panel ancho: en el angosto no caben las cinco pestañas
  const isLargeScreen = useMediaQuery((theme) => theme.breakpoints.up('lg'));
  const showCounts = isExpanded || isLargeScreen;

  // Confirmation modal state for copying global characters
  const [confirmCopyOpen, setConfirmCopyOpen] = useState(false);
  const [pendingCopyList, setPendingCopyList] = useState([]);

  const lastHandledFocusIdRef = useRef(null);

  // New relationship form state
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [relType, setRelType] = useState('Aliado');
  const [relDesc, setRelDesc] = useState('');
  const [selectedCharacterIds, setSelectedCharacterIds] = useState([]);

  const handleAddRelationship = async (e) => {
    e.preventDefault();
    if (!sourceId || !targetId || sourceId === targetId) return;

    if (onCreateRelationship) {
      await onCreateRelationship({
        source_character_id: sourceId,
        target_character_id: targetId,
        relationship_type: relType,
        description: relDesc.trim(),
      });
    }

    setSourceId('');
    setTargetId('');
    setRelType('Aliado');
    setRelDesc('');
  };

  const toggleCharacterSelection = (characterId, event) => {
    if (!event?.ctrlKey && !event?.metaKey) {
      setSelectedCharacterIds((current) => (current.includes(characterId) ? [] : [characterId]));
      return;
    }

    setSelectedCharacterIds((current) =>
      current.includes(characterId)
        ? current.filter((id) => id !== characterId)
        : [...current, characterId]
    );
  };

  // Clic: abre la ficha. Ctrl/⌘ + clic selecciona; con una selección activa, el clic normal la cambia.
  const handleCardSelect = (character, event) => {
    if (!selectedCharacterIds.length && !event?.ctrlKey && !event?.metaKey) {
      if (onOpenEditCharacter) onOpenEditCharacter(character);
      return;
    }
    toggleCharacterSelection(character.id, event);
  };

  // Eliminar desde el menú de una carta pide confirmación antes de borrar
  const handleDeleteOne = async (charId) => {
    const character = characters.find((c) => c.id === charId);
    const accepted = await confirm({
      title: tDelete('characterTitle'),
      description: tDelete('characterDescription', { name: character?.name || tDelete('thisCharacter') }),
      confirmText: tCommon('delete'),
      tone: 'danger',
    });
    if (!accepted || !onDeleteCharacter) return;
    onDeleteCharacter(charId);
    setSelectedCharacterIds((current) => current.filter((id) => id !== charId));
  };

  const handleDeleteSelected = async () => {
    const total = selectedCharacterIds.length;
    const accepted = await confirm({
      title: total === 1 ? tDelete('characterTitle') : tDelete('charactersTitle', { count: total }),
      description: tDelete('charactersDescription'),
      confirmText: tCommon('delete'),
      tone: 'danger',
    });
    if (accepted) {
      selectedCharacterIds.forEach((id) => onDeleteCharacter && onDeleteCharacter(id));
      setSelectedCharacterIds([]);
    }
  };

  const handleSetSelectedGlobal = async (isGlobal) => {
    if (!selectedCharacterIds.length || !onSetCharactersGlobal) return;
    await onSetCharactersGlobal(selectedCharacterIds, isGlobal);
    setSelectedCharacterIds([]);
  };

  const handleCopyAsLocal = async (idsToCopy) => {
    if (!onCopyCharactersAsLocal || !idsToCopy?.length) return;
    const result = await onCopyCharactersAsLocal(idsToCopy);
    if (!result?.error && result?.data?.length) {
      setSelectedCharacterIds([]);
      setTabIndex(0);
      const firstNewId = result.data[0].id;
      setTimeout(() => {
        const el = document.getElementById(`character-card-${firstNewId}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 250);
    }
  };

  const handleRequestCopyAsLocal = (charsOrIds) => {
    if (!charsOrIds || (Array.isArray(charsOrIds) && !charsOrIds.length)) return;
    const targetChars = Array.isArray(charsOrIds)
      ? typeof charsOrIds[0] === 'object'
        ? charsOrIds
        : characters.filter((c) => charsOrIds.includes(c.id))
      : typeof charsOrIds === 'object'
      ? [charsOrIds]
      : characters.filter((c) => c.id === charsOrIds);

    if (!targetChars.length) return;
    setPendingCopyList(targetChars);
    setConfirmCopyOpen(true);
  };

  // Filter local vs global
  const localCharacters = characters.filter((c) => !c.is_global);
  const globalCharacters = characters.filter((c) => c.is_global);

  // Auto-scroll to focused character
  useEffect(() => {
    if (focusedCharacterId && focusedCharacterId !== lastHandledFocusIdRef.current) {
      lastHandledFocusIdRef.current = focusedCharacterId;
      const targetChar = characters.find((c) => c.id === focusedCharacterId);
      if (targetChar) {
        setTabIndex(targetChar.is_global ? 1 : 0);
        selectCatalog(null);
        // Solo se muestra y resalta: no se selecciona, para que el clic siga abriendo la ficha
        setTimeout(() => {
          const el = document.getElementById(`character-card-${focusedCharacterId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('flash-highlight');
            setTimeout(() => el.classList.remove('flash-highlight'), 1600);
          }
        }, 200);
      }
    }
  }, [focusedCharacterId, characters, selectCatalog]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden', position: 'relative' }}>
      {/* Subtabs for Characters */}
      <Tabs
        className="detail-panel-bar detail-subheader"
        value={activeCatalog || tabIndex}
        onChange={(e, val) => {
          if (typeof val === 'number') {
            setTabIndex(val);
            selectCatalog(null);
          } else {
            selectCatalog(val);
          }
        }}
        // Cada pestaña mide lo que su nombre y se reparte el sobrante; si aun así no caben, se desplazan
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider', flexShrink: 0, '& .MuiTab-root': { flex: '1 0 auto' } }}
      >
        {[
          { value: 0, label: tPanel('sheets'), count: localCharacters.length },
          { value: 'archetypes', label: tPanel('archetypes') },
          { value: 'tags', label: tPanel('tags') },
          { value: 1, label: tPanel('global'), count: globalCharacters.length },
          { value: 2, label: tPanel('links'), count: relationships.length },
        ].filter(({ value }) => !sheetAside || typeof value === 'string').map(({ value, label, count }) => (
          <Tab
            key={value}
            value={value}
            label={
              <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.8, whiteSpace: 'nowrap' }}>
                {label}
                {showCounts && count !== undefined && (
                  <Box component="span" sx={{ minWidth: 20, px: 0.6, borderRadius: '10px', fontSize: '0.72rem', lineHeight: '19px', bgcolor: 'background.paper', '.Mui-selected &': { bgcolor: 'primary.main', color: 'primary.contrastText' } }}>
                    {count}
                  </Box>
                )}
              </Box>
            }
            sx={{ minHeight: 55, minWidth: 0, py: 0.5, px: 0.7, fontSize: '0.76rem', fontWeight: 700, textTransform: 'none' }}
          />
        ))}
      </Tabs>

      {/* Catálogos: siguen montados para conservar lo escrito al cambiar de pestaña */}
      <CharacterArchetypeManagerModal
        open={activeCatalog === 'archetypes'}
        onClose={backToSheet}
        customArchetypes={catalog.customArchetypes}
        characters={catalog.characters}
        onCreateArchetype={catalog.createArchetype}
        onUpdateArchetype={catalog.updateArchetype}
        onDeleteArchetype={catalog.deleteArchetype}
      />
      <CharacterTagManagerModal
        open={activeCatalog === 'tags'}
        onClose={backToSheet}
        tags={catalog.tags}
        characters={catalog.characters}
        onCreateTag={catalog.createTag}
        onUpdateTag={catalog.updateTag}
        onDeleteTag={catalog.deleteTag}
      />

      {/* Main Content Area */}
      {!activeCatalog && (
      <Box ref={containerRef} sx={{ p: { xs: 1.5, sm: 2 }, overflowY: 'auto', flexGrow: 1, pb: selectedCharacterIds.length ? 10 : 2, ...corkBoardSx }}>
        {/* La clave hace que cada pestaña entre con una transición corta */}
        <Box key={tabIndex} sx={{ animation: 'detail-fade-in 220ms ease-out' }}>
        {/* TAB 0: FICHAS LOCALES */}
        {tabIndex === 0 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <CustomButton
                variant="contained"
                size="small"
                startIcon={<AddIcon fontSize="small" />}
                onClick={onOpenCreateCharacter}
                sx={{ flex: 1, height: 38, fontSize: '0.82rem', fontWeight: 700 }}
              >
                {tPanel('newCharacter')}
              </CustomButton>

              <IconAction
                label={tPanel('advanced')}
                onClick={() => setActiveView(WORKSPACE_VIEW_KEYS.CHARACTERS)}
                sx={{ width: 38, height: 38, flexShrink: 0, border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper', color: 'secondary.main' }}
              >
                <AccountTreeOutlinedIcon fontSize="small" />
              </IconAction>
            </Box>

            {localCharacters.length === 0 ? (
              <Box sx={{ ...boardLabelSx, textAlign: 'center', py: 3, color: 'text.secondary' }}>
                <Illustration name="characters" width={180} sx={{ mb: 1 }} />
                <Typography variant="body2" sx={{ fontSize: '0.84rem' }}>
                  {tPanel('emptyLocal')}
                </Typography>
              </Box>
            ) : (
              <Box
                sx={{
                  display: isExpanded ? 'grid' : 'flex',
                  gridTemplateColumns: isExpanded ? 'repeat(auto-fill, minmax(240px, 1fr))' : 'none',
                  flexDirection: isExpanded ? 'none' : 'column',
                  gap: 1,
                  ...panelCardsSx,
                }}
              >
                {localCharacters.map((char) => (
                  <CharacterCard
                    key={char.id}
                    character={char}
                    selectable
                    selected={selectedCharacterIds.includes(char.id)}
                    onSelect={(id, event) => handleCardSelect(char, event)}
                    onEdit={onOpenEditCharacter}
                    onClone={onOpenCloneCharacter}
                    onDelete={onDeleteCharacter ? handleDeleteOne : undefined}
                    onMakeGlobal={() => onSetCharactersGlobal && onSetCharactersGlobal([char.id], true)}
                    onRoleChange={onRoleChange}
                  />
                ))}
              </Box>
            )}
          </Box>
        )}

        {/* TAB 1: PERSONAJES GLOBALES */}
        {tabIndex === 1 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box sx={{ ...boardLabelSx, width: 'auto', mx: 0, px: 1.5, py: 1.2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>
                {tPanel('globalHint')}
              </Typography>
            </Box>

            {globalCharacters.length === 0 ? (
              <Box sx={{ ...boardLabelSx, textAlign: 'center', py: 3, color: 'text.secondary' }}>
                <Illustration name="globe" width={180} sx={{ mb: 1 }} />
                <Typography variant="body2" sx={{ fontSize: '0.84rem' }}>
                  {tPanel('emptyGlobal')}
                </Typography>
              </Box>
            ) : (
              <Box
                sx={{
                  display: isExpanded ? 'grid' : 'flex',
                  gridTemplateColumns: isExpanded ? 'repeat(auto-fill, minmax(240px, 1fr))' : 'none',
                  flexDirection: isExpanded ? 'none' : 'column',
                  gap: 1,
                  ...panelCardsSx,
                }}
              >
                {globalCharacters.map((char) => (
                  <CharacterCard
                    key={char.id}
                    character={char}
                    selectable
                    selected={selectedCharacterIds.includes(char.id)}
                    onSelect={(id, event) => handleCardSelect(char, event)}
                    onEdit={onOpenEditCharacter}
                    onClone={onOpenCloneCharacter}
                    onDelete={onDeleteCharacter ? handleDeleteOne : undefined}
                    onMakeLocal={() => onSetCharactersGlobal && onSetCharactersGlobal([char.id], false)}
                    onRoleChange={onRoleChange}
                    onCopyAsLocal={handleRequestCopyAsLocal}
                  />
                ))}
              </Box>
            )}
          </Box>
        )}

        {/* TAB 2: VÍNCULOS Y RELACIONES */}
        {tabIndex === 2 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Paper variant="outlined" sx={{ p: 1.8, borderRadius: 2 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', mb: 1.5, display: 'block', color: 'primary.main' }}>
                {tPanel('newLink')}
              </Typography>

              <Box component="form" onSubmit={handleAddRelationship} sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                <TextField
                  select
                  size="small"
                  label={tPanel('source')}
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                  fullWidth
                  required
                >
                  {characters.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  size="small"
                  label={tPanel('linkType')}
                  value={relType}
                  onChange={(e) => setRelType(e.target.value)}
                  fullWidth
                >
                  {RELATIONSHIP_TYPES.map((t) => (
                    <MenuItem key={t} value={t}>
                      {listText('relationship', t)}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  size="small"
                  label={tPanel('target')}
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  fullWidth
                  required
                >
                  {characters
                    .filter((c) => c.id !== sourceId)
                    .map((c) => (
                      <MenuItem key={c.id} value={c.id}>
                        {c.name}
                      </MenuItem>
                    ))}
                </TextField>

                <TextField
                  size="small"
                  label={tPanel('linkDetail')}
                  placeholder={tPanel('linkPlaceholder')}
                  value={relDesc}
                  onChange={(e) => setRelDesc(e.target.value)}
                  fullWidth
                />

                <CustomButton type="submit" variant="contained" size="small" disabled={!sourceId || !targetId || sourceId === targetId} sx={{ mt: 0.5 }}>
                  {tPanel('saveLink')}
                </CustomButton>
              </Box>
            </Paper>

            <Box>
              <Typography variant="caption" sx={{ ...boardLabelSx, mx: 0, px: 1.4, py: 0.5, fontWeight: 800, textTransform: 'uppercase', color: 'text.secondary', display: 'block', mb: 1.2 }}>
                {tPanel('existingLinks', { count: relationships.length })}
              </Typography>

              {relationships.length === 0 ? (
                <Box sx={{ ...boardLabelSx, textAlign: 'center', py: 2 }}>
                  <Illustration name="links" width={180} sx={{ mb: 1 }} />
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                    {tPanel('emptyLinks')}
                  </Typography>
                </Box>
              ) : (
                <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {relationships.map((rel) => {
                    const source = characters.find((c) => c.id === rel.source_character_id);
                    const target = characters.find((c) => c.id === rel.target_character_id);

                    return (
                      <Paper
                        key={rel.id}
                        variant="outlined"
                        sx={{
                          p: 1.2,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1,
                        }}
                      >
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, flexWrap: 'wrap' }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.82rem' }}>
                              {source?.name || tPanel('unknown')}
                            </Typography>
                            <Chip label={listText('relationship', rel.relationship_type)} size="small" color="primary" sx={{ height: 18, fontSize: '0.65rem' }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.82rem' }}>
                              {target?.name || tPanel('unknown')}
                            </Typography>
                          </Box>
                          {rel.description && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3, fontSize: '0.74rem' }}>
                              {rel.description}
                            </Typography>
                          )}
                        </Box>

                        <Tooltip title={tPanel('deleteLink')}>
                          <Button
                            size="small"
                            color="error"
                            onClick={() => onDeleteRelationship && onDeleteRelationship(rel.id)}
                            sx={{ minWidth: 28, p: 0.4 }}
                          >
                            <DeleteOutlineIcon fontSize="small" />
                          </Button>
                        </Tooltip>
                      </Paper>
                    );
                  })}
                </List>
              )}
            </Box>
          </Box>
        )}
        </Box>
      </Box>
      )}

      {/* Floating Selection Bar for Batch Actions */}
      {!activeCatalog && selectedCharacterIds.length > 0 && (
        <SelectionActionBar
          position="panel"
          count={selectedCharacterIds.length}
          onClear={() => setSelectedCharacterIds([])}
          actions={[
            {
              key: 'select-all',
              label: tPanel('selectAll'),
              icon: <SelectAllIcon fontSize="small" />,
              onClick: () => setSelectedCharacterIds(characters.map((c) => c.id)),
            },
            {
              key: 'copy-local',
              label: tPanel('copy'),
              icon: <BookmarkAddOutlinedIcon fontSize="small" />,
              onClick: () => handleRequestCopyAsLocal(selectedCharacterIds),
            },
            {
              key: 'make-global',
              label: tPanel('makeGlobal'),
              icon: <PublicOutlinedIcon fontSize="small" />,
              onClick: () => handleSetSelectedGlobal(true),
            },
            {
              key: 'remove-global',
              label: tPanel('removeGlobal'),
              icon: <PeopleOutlineIcon fontSize="small" />,
              onClick: () => handleSetSelectedGlobal(false),
            },
            {
              key: 'delete',
              label: tPanel('deleteSelected'),
              icon: <DeleteOutlineIcon fontSize="small" />,
              onClick: handleDeleteSelected,
              color: 'error',
            },
          ]}
        />
      )}

      {/* Modal confirmation for copy */}
      <CopyGlobalConfirmModal
        open={confirmCopyOpen}
        onClose={() => setConfirmCopyOpen(false)}
        charactersToCopy={pendingCopyList}
        currentStoryId={storyId}
        onConfirm={() => handleCopyAsLocal(pendingCopyList.map((c) => c.id))}
      />
    </Box>
  );
}

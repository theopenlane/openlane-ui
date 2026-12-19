'use client'

import { useMemo, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { ChevronDown, Check } from 'lucide-react'
import { FormField, FormItem, FormControl, FormLabel, FormMessage } from '@theopenlane/ui/form'
import { Popover, PopoverContent, PopoverTrigger } from '@theopenlane/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@theopenlane/ui/command'
import { cn } from '@theopenlane/ui/lib/utils'
import { useGetSubprocessors } from '@/lib/graphql-hooks/subprocessor'
import { useAsyncCommandSearch } from '@theopenlane/ui/use-async-command-search'
import { type CreateSubprocessorMutation } from '@repo/codegen/src/schema'
import { StoredLogoImage } from '@/components/shared/stored-logo/stored-logo-image'

const MIN_SEARCH_LENGTH = 2

type SubprocessorOption = {
  label: string
  value: string
  logoFileId?: string | null
  logoRemoteURL?: string | null
}

type SubprocessorSource = {
  id?: string | null
  name?: string | null
  logoFileID?: string | null
  logoRemoteURL?: string | null
}

const toOption = (source?: SubprocessorSource | null): SubprocessorOption | null =>
  source?.id
    ? {
        label: source.name ?? '',
        value: source.id,
        logoFileId: source.logoFileID,
        logoRemoteURL: source.logoRemoteURL,
      }
    : null

const OptionLogo = ({ option }: { option?: SubprocessorOption | null }) => (
  <StoredLogoImage fileId={option?.logoFileId} remoteUrl={option?.logoRemoteURL} alt="" size={20} className="h-5 w-5 rounded-md object-contain shrink-0" />
)

interface SubprocessorSelectFieldProps {
  isEditing: boolean
  createdSubprocessor?: CreateSubprocessorMutation['createSubprocessor']['subprocessor'] | null
}

export const SubprocessorSelectField = ({ isEditing, createdSubprocessor }: SubprocessorSelectFieldProps) => {
  const [open, setOpen] = useState(false)
  const [pickedOption, setPickedOption] = useState<SubprocessorOption | null>(null)

  const { searchText, setSearchText, debouncedTerm, hasMinLength, canQuery, getIsSearching } = useAsyncCommandSearch({ minLength: MIN_SEARCH_LENGTH })

  const { subprocessors, isFetching } = useGetSubprocessors({
    where: {
      hasTrustCenterSubprocessors: false,
      nameContainsFold: debouncedTerm,
    },
    pagination: {
      page: 1,
      pageSize: 10,
      query: { first: 10 },
    },
    enabled: canQuery,
  })

  const isSearching = getIsSearching(isFetching)

  const subprocessorOptions = useMemo(() => subprocessors?.map(toOption).filter((option): option is SubprocessorOption => option !== null) ?? [], [subprocessors])

  const visibleOptions = hasMinLength && !isSearching ? subprocessorOptions : []

  const {
    control,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext()

  const selectedValue = watch('subprocessorID')

  const selectedOption = useMemo(() => {
    const created = toOption(createdSubprocessor)
    if (created && selectedValue === created.value) {
      return created
    }

    if (pickedOption && selectedValue === pickedOption.value) {
      return pickedOption
    }

    return subprocessorOptions.find((opt) => opt.value === selectedValue)
  }, [subprocessorOptions, selectedValue, createdSubprocessor, pickedOption])

  return (
    <FormField
      control={control}
      name="subprocessorID"
      render={() => (
        <FormItem>
          <FormLabel>Subprocessor</FormLabel>

          <FormControl>
            {isEditing ? (
              <Popover modal open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                  <div className="flex text-sm h-10 px-3 justify-between border bg-input rounded-md items-center cursor-pointer w-full">
                    <div className="flex items-center gap-2 truncate">
                      <OptionLogo option={selectedOption} />
                      <span className="truncate">{selectedOption?.label ?? 'Select subprocessor'}</span>
                    </div>
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </div>
                </PopoverTrigger>

                <PopoverContent className="p-0 border w-(--radix-popover-trigger-width) min-w-(--radix-popover-trigger-width) flex flex-col" align="start">
                  <Command shouldFilter={false}>
                    <CommandInput placeholder="Search subprocessors..." value={searchText} onValueChange={setSearchText} searching={isSearching} />

                    <CommandList>
                      <CommandEmpty>{isSearching ? 'Searching...' : hasMinLength ? 'No subprocessor found.' : `Type at least ${MIN_SEARCH_LENGTH} characters to search.`}</CommandEmpty>

                      <CommandGroup>
                        {visibleOptions.map((option) => (
                          <CommandItem
                            key={option.value}
                            value={option.value}
                            onSelect={() => {
                              setPickedOption(option)
                              setValue('subprocessorID', option.value)
                              setOpen(false)
                            }}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <Check className={cn('h-4 w-4', selectedValue === option.value ? 'opacity-100' : 'opacity-0')} />

                            <OptionLogo option={option} />

                            <span className="truncate">{option.label}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <OptionLogo option={selectedOption} />
                <span>{selectedOption?.label ?? '—'}</span>
              </div>
            )}
          </FormControl>

          <FormMessage error={errors.subprocessorID} />
        </FormItem>
      )}
    />
  )
}
